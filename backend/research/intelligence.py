"""Source intelligence, evidence coverage, conflict cues, and report parsing."""

from __future__ import annotations

import re
from urllib.parse import urlsplit

from backend.schemas import (
    ConflictCue,
    EvidenceEvaluation,
    ReportSections,
    SourceItem,
    SubQuestionCoverage,
)
from backend.research.researchmate import _meaningful_terms, normalize_url

_NEGATION_WORDS = {"not", "no", "never", "unlikely", "fail", "fails", "failed", "cannot", "decline", "declined", "decrease", "decreased", "lower", "worse", "risk", "harm"}
_AFFIRM_WORDS = {"yes", "confirmed", "proven", "increase", "increased", "growth", "grew", "higher", "better", "benefit", "benefits", "improve", "improved", "effective", "safe"}
_NUMBER_RE = re.compile(
    r"\b(\d{1,3}(?:,\d{3})*(?:\.\d+)?)\s*(%|(?:percent|billion|million|thousand|gw|mw|twh|kwh|x)\b)",
    re.IGNORECASE,
)


def extract_domain(url: str) -> str:
    try:
        host = urlsplit(url).hostname or ""
        return host.removeprefix("www.").lower()
    except ValueError:
        return ""


def deduplicate_with_stats(
    results: list[dict],
    question: str,
    queries: list[str],
) -> tuple[list[dict], int, int]:
    """Deduplicate search results by normalized URL and near-duplicate text.

    Returns (filtered_results, duplicate_urls_removed, near_duplicates_removed).
    """
    search_terms = set(_meaningful_terms(" ".join([question, *queries])))
    unique_by_url: dict[str, dict] = {}
    dup_urls = 0

    for item in results:
        if not isinstance(item, dict):
            continue
        url = item.get("url", "")
        key = normalize_url(url) if isinstance(url, str) else None
        if not key:
            continue
        if key in unique_by_url:
            dup_urls += 1
            prev_score = _safe_score(unique_by_url[key])
            if _safe_score(item) > prev_score:
                unique_by_url[key] = item
        else:
            unique_by_url[key] = item

    # Filter clearly irrelevant entries
    relevant: list[dict] = []
    for item in unique_by_url.values():
        candidate_terms = set(
            _meaningful_terms(f"{item.get('title', '')} {item.get('snippet', '')}")
        )
        score = _safe_score(item)
        if not search_terms or search_terms.intersection(candidate_terms) or score >= 0.72:
            relevant.append(item)

    relevant.sort(key=_safe_score, reverse=True)

    # Near-duplicate detection on title + snippet token sets
    kept: list[dict] = []
    kept_term_sets: list[set[str]] = []
    near_dups = 0
    for item in relevant:
        terms = set(
            _meaningful_terms(f"{item.get('title', '')} {item.get('snippet', '')}")
        )
        if len(terms) >= 6:
            is_near_dup = any(
                _jaccard(terms, existing) >= 0.78 for existing in kept_term_sets
            )
            if is_near_dup:
                near_dups += 1
                continue
        kept.append(item)
        kept_term_sets.append(terms)

    return kept, dup_urls, near_dups


def extract_cited_ids(answer_markdown: str, sources: list[SourceItem]) -> set[str]:
    valid_ids = {s.id for s in sources}
    found = {f"S{num}" for num in re.findall(r"\[S(\d+)\]", answer_markdown)}
    # Also match converted [1](<url>) links if present
    for s in sources:
        num = s.id.removeprefix("S")
        if f"[{num}](<{s.url}>)" in answer_markdown:
            found.add(s.id)
    return found & valid_ids


def evaluate_evidence(
    sub_questions: list[str],
    sources: list[SourceItem],
    *,
    duplicate_urls_removed: int = 0,
    near_duplicates_removed: int = 0,
    cited_ids: set[str] | None = None,
) -> EvidenceEvaluation:
    """Evaluate sub-question coverage, provenance mix, and heuristic conflict cues."""
    coverage_items: list[SubQuestionCoverage] = []
    gaps: list[str] = []

    source_terms_map = {
        s.id: set(_meaningful_terms(f"{s.title} {s.content} {s.snippet}"))
        for s in sources
    }

    for sq in sub_questions:
        sq_terms = set(_meaningful_terms(sq))
        if not sq_terms:
            continue
        matched_ids: list[str] = []
        matched_union: set[str] = set()
        page_count = 0
        snippet_count = 0

        for s in sources:
            overlap = sq_terms & source_terms_map[s.id]
            ratio = len(overlap) / len(sq_terms)
            if len(overlap) >= 2 or ratio >= 0.4:
                matched_ids.append(s.id)
                matched_union.update(overlap)
                if s.retrieved_as == "page":
                    page_count += 1
                else:
                    snippet_count += 1

        coverage_ratio = round(len(matched_union) / len(sq_terms), 2)
        if page_count >= 1 and coverage_ratio >= 0.55 and len(matched_ids) >= 2:
            status = "covered"
        elif matched_ids and coverage_ratio >= 0.35:
            status = "partial"
            if page_count == 0:
                gaps.append(
                    f"Sub-question \"{sq}\" relies only on search snippets; full page content could not be extracted."
                )
            elif len(matched_ids) < 2:
                gaps.append(
                    f"Sub-question \"{sq}\" is supported by only 1 source ({matched_ids[0]}); independent corroboration is limited."
                )
        else:
            status = "missing"
            gaps.append(
                f"Sub-question \"{sq}\" lacks sufficient retrieved evidence."
            )

        coverage_items.append(
            SubQuestionCoverage(
                sub_question=sq,
                status=status,
                matched_source_ids=matched_ids,
                page_source_count=page_count,
                snippet_only_count=snippet_count,
                term_coverage_ratio=coverage_ratio,
            )
        )

    fetched_page_count = sum(1 for s in sources if s.retrieved_as == "page")
    snippet_only_count = sum(1 for s in sources if s.retrieved_as != "page")

    if sources and fetched_page_count == 0:
        gaps.append(
            "No full webpages could be extracted; findings rely solely on search-result snippets."
        )
    elif snippet_only_count > 0:
        gaps.append(
            f"{snippet_only_count} of {len(sources)} source(s) could only be reviewed via search-result snippets."
        )

    conflicts = detect_conflict_cues(sources)
    if conflicts:
        gaps.append(
            f"{len(conflicts)} potential discrepancy cue(s) detected across sources; review the Conflicting Information section carefully."
        )

    if cited_ids is not None:
        cited_count = len(cited_ids)
    else:
        cited_count = sum(1 for s in sources if s.cited)

    return EvidenceEvaluation(
        total_retrieved=len(sources),
        fetched_page_count=fetched_page_count,
        snippet_only_count=snippet_only_count,
        cited_source_count=cited_count,
        duplicate_urls_removed=duplicate_urls_removed,
        near_duplicates_removed=near_duplicates_removed,
        coverage=coverage_items,
        conflicts=conflicts,
        gaps=list(dict.fromkeys(gaps)),
    )


def detect_conflict_cues(sources: list[SourceItem], max_cues: int = 4) -> list[ConflictCue]:
    """Identify potential numeric or directional discrepancies across distinct sources.

    This is a transparent lexical heuristic designed to surface comparisons for
    human verification, not an automated truth verdict.
    """
    sentences_by_source: list[tuple[SourceItem, list[tuple[str, set[str], set[tuple[str, str]]]]]] = []
    for s in sources:
        text = s.content or s.snippet
        if not text:
            continue
        raw_sentences = re.split(r"(?<=[.!?])\s+", text)
        parsed = []
        for sent in raw_sentences[:25]:
            sent = " ".join(sent.split())
            if len(sent.split()) < 6 or len(sent) > 320:
                continue
            terms = set(_meaningful_terms(sent))
            nums = {
                (m.group(1).replace(",", ""), (m.group(2) or "").lower())
                for m in _NUMBER_RE.finditer(sent)
                if len(m.group(1)) <= 6
            }
            parsed.append((sent, terms, nums))
        sentences_by_source.append((s, parsed))

    cues: list[ConflictCue] = []
    seen_pairs: set[tuple[str, str]] = set()

    for i in range(len(sentences_by_source)):
        src_a, sents_a = sentences_by_source[i]
        for j in range(i + 1, len(sentences_by_source)):
            src_b, sents_b = sentences_by_source[j]
            if (src_a.id, src_b.id) in seen_pairs:
                continue
            found = _find_pair_conflict(src_a, sents_a, src_b, sents_b)
            if found:
                cues.append(found)
                seen_pairs.add((src_a.id, src_b.id))
                if len(cues) >= max_cues:
                    return cues
    return cues


def _find_pair_conflict(src_a, sents_a, src_b, sents_b) -> ConflictCue | None:
    for sent_a, terms_a, nums_a in sents_a:
        for sent_b, terms_b, nums_b in sents_b:
            shared = sorted(terms_a & terms_b)
            if len(shared) < 3:
                continue
            # Check divergent numeric figures with identical unit (e.g. % vs %)
            if nums_a and nums_b:
                for val_a, unit_a in nums_a:
                    if not unit_a:
                        continue
                    for val_b, unit_b in nums_b:
                        if unit_a == unit_b and val_a != val_b:
                            return ConflictCue(
                                topic_terms=shared[:5],
                                source_a_id=src_a.id,
                                source_a_excerpt=sent_a,
                                source_b_id=src_b.id,
                                source_b_excerpt=sent_b,
                                note=(
                                    f"Sources report different '{unit_a}' figures "
                                    f"({val_a}{unit_a} vs {val_b}{unit_b}) on overlapping terms. "
                                    "Check whether they refer to different timeframes, scopes, or definitions."
                                ),
                            )
            # Check directional polarity divergence on same topic terms
            if len(shared) >= 4:
                a_neg = bool(terms_a & _NEGATION_WORDS)
                a_pos = bool(terms_a & _AFFIRM_WORDS)
                b_neg = bool(terms_b & _NEGATION_WORDS)
                b_pos = bool(terms_b & _AFFIRM_WORDS)
                if (a_neg and not a_pos and b_pos and not b_neg) or (
                    a_pos and not a_neg and b_neg and not b_pos
                ):
                    return ConflictCue(
                        topic_terms=shared[:5],
                        source_a_id=src_a.id,
                        source_a_excerpt=sent_a,
                        source_b_id=src_b.id,
                        source_b_excerpt=sent_b,
                        note=(
                            "Potentially contrasting tone or claims on shared topic terms. "
                            "Verify context in the linked sources."
                        ),
                    )
    return None


def parse_report_sections(markdown_text: str) -> ReportSections:
    """Split structured Markdown headings into report sections without losing text."""
    text = markdown_text.strip()
    if not text:
        return ReportSections()

    section_map: dict[str, list[str]] = {
        "executive_summary": [],
        "key_findings": [],
        "detailed_analysis": [],
        "supporting_evidence": [],
        "conflicting_information": [],
        "gaps_and_limitations": [],
        "conclusion": [],
    }

    current_bucket = "executive_summary"
    has_headings = False

    for line in text.splitlines():
        heading_match = re.match(r"^(#{1,3})\s+(.+?)\s*$", line)
        if heading_match:
            has_headings = True
            title = heading_match.group(2).strip().lower()
            bucket = _classify_heading(title)
            if bucket is None:
                # Keep custom subheading inside detailed_analysis
                current_bucket = "detailed_analysis"
                section_map[current_bucket].append(line)
            else:
                current_bucket = bucket
            continue
        section_map[current_bucket].append(line)

    if not has_headings:
        return ReportSections(executive_summary=text)

    findings_raw = "\n".join(section_map["key_findings"]).strip()
    findings_list = []
    for line in findings_raw.splitlines():
        stripped = line.strip()
        if re.match(r"^[-*•]\s+", stripped):
            findings_list.append(re.sub(r"^[-*•]\s+", "", stripped).strip())
        elif re.match(r"^\d+[.)]\s+", stripped):
            findings_list.append(re.sub(r"^\d+[.)]\s+", "", stripped).strip())
        elif stripped and findings_list:
            findings_list[-1] += " " + stripped
        elif stripped:
            findings_list.append(stripped)

    return ReportSections(
        executive_summary="\n".join(section_map["executive_summary"]).strip(),
        key_findings=findings_list,
        detailed_analysis="\n".join(section_map["detailed_analysis"]).strip(),
        supporting_evidence="\n".join(section_map["supporting_evidence"]).strip(),
        conflicting_information="\n".join(section_map["conflicting_information"]).strip(),
        gaps_and_limitations="\n".join(section_map["gaps_and_limitations"]).strip(),
        conclusion="\n".join(section_map["conclusion"]).strip(),
    )


def _classify_heading(title: str) -> str | None:
    if any(k in title for k in ("executive summary", "overview", "summary", "direct answer", "tldr")):
        return "executive_summary"
    if any(k in title for k in ("key finding", "main finding", "highlights", "takeaways")):
        return "key_findings"
    if any(k in title for k in ("supporting evidence", "evidence summary", "evidence strength", "sources")):
        return "supporting_evidence"
    if any(k in title for k in ("conflict", "disagree", "contradict", "discrepanc", "debate")):
        return "conflicting_information"
    if any(k in title for k in ("gap", "limitation", "unverified", "caveat", "uncertainty")):
        return "gaps_and_limitations"
    if any(k in title for k in ("conclusion", "bottom line", "final assessment")):
        return "conclusion"
    if any(k in title for k in ("detailed analysis", "analysis", "background", "comparison", "findings", "context")):
        return "detailed_analysis"
    return None


def _jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def _safe_score(item: dict) -> float:
    try:
        return float(item.get("score", 0.0) or 0.0)
    except (TypeError, ValueError):
        return 0.0
