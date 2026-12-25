"""Export ResearchReport payloads to PDF, Markdown, and structured JSON."""

from __future__ import annotations

import json

from backend.schemas import ResearchReport
from backend.exports.pdf import make_report_pdf
from backend.research.researchmate import link_citations


def export_markdown(report: ResearchReport) -> str:
    """Build a polished Markdown report from a structured ResearchReport."""
    source_dicts = [s.model_dump() for s in report.sources]
    linked_answer = link_citations(report.answer_markdown, source_dicts)

    lines: list[str] = [
        f"# {report.title}",
        "",
        f"> **ResearchMate AI** · **Mode:** {report.depth} · **Generated:** {report.generated_at}",
        f"> **Question:** {report.question}",
    ]
    if report.rounds_executed:
        lines.append(
            f"> **Research rounds:** {report.rounds_executed} · **Cited sources:** {sum(1 for s in report.sources if s.cited)}"
        )
    lines.extend(["", "---", "", linked_answer])

    if report.topic_breakdown:
        lines.extend(
            [
                "",
                "---",
                "",
                "## Topic-wise Breakdown (Lexical Grouping)",
                "",
                "_Generated using TF-IDF vectorization and K-Means clustering on extracted text chunks. Reflects shared vocabulary rather than semantic verification._",
                "",
            ]
        )
        for cluster in report.topic_breakdown:
            kw = ", ".join(cluster.keywords[:8])
            lines.append(f"### {cluster.label}")
            if kw:
                lines.append(f"**Keywords:** {kw}")
            if cluster.summary:
                lines.append("")
                lines.append(cluster.summary)
            lines.append("")

    if report.evidence_evaluation.conflicts:
        lines.extend(
            [
                "---",
                "",
                "## Heuristic Discrepancy Cues",
                "",
            ]
        )
        for idx, cue in enumerate(report.evidence_evaluation.conflicts, 1):
            lines.append(
                f"{idx}. **{cue.source_a_id} vs {cue.source_b_id}** ({', '.join(cue.topic_terms)}): {cue.note}"
            )
            lines.append(f"   - *{cue.source_a_id}:* \"{cue.source_a_excerpt}\"")
            lines.append(f"   - *{cue.source_b_id}:* \"{cue.source_b_excerpt}\"")
        lines.append("")

    if report.gaps_and_limitations:
        lines.extend(
            [
                "---",
                "",
                "## Research Gaps & Limitations",
                "",
            ]
        )
        for gap in report.gaps_and_limitations:
            lines.append(f"- {gap}")
        lines.append("")

    if report.sources:
        lines.extend(["---", "", "## Sources & References", ""])
        for idx, source in enumerate(report.sources, 1):
            title = " ".join(source.title.split())
            title = title.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")
            provenance = (
                "Fetched page content"
                if source.retrieved_as == "page"
                else "Search snippet only"
            )
            meta = [provenance]
            if source.publisher:
                meta.append(source.publisher)
            if source.published_date:
                meta.append(source.published_date)
            num = source.id.removeprefix("S") if source.id.startswith("S") else str(idx)
            lines.append(
                f"{num}. [{title}](<{source.url}>) — {' · '.join(meta)}"
            )

    if report.notes:
        lines.extend(["", "---", "", "> **Notes:** " + " ".join(report.notes)])

    return "\n".join(lines).strip()


def export_json(report: ResearchReport) -> str:
    """Return a cleanly formatted JSON representation of the full research report."""
    payload = {
        "project": "ResearchMate AI",
        "version": "2.0.0",
        "run_id": report.run_id,
        "title": report.title,
        "question": report.question,
        "mode": report.mode,
        "depth": report.depth,
        "status": report.status,
        "searched": report.searched,
        "generated_at": report.generated_at,
        "elapsed_ms": report.elapsed_ms,
        "rounds_executed": report.rounds_executed,
        "plan": report.plan.model_dump() if report.plan else None,
        "summary": report.sections.executive_summary,
        "key_findings": report.sections.key_findings,
        "sections": report.sections.model_dump(),
        "answer_markdown": export_markdown(report),
        "topic_breakdown": [c.model_dump() for c in report.topic_breakdown],
        "evidence_evaluation": report.evidence_evaluation.model_dump(),
        "gaps_and_limitations": report.gaps_and_limitations,
        "sources": [s.model_dump() for s in report.sources],
        "citations_map": {s.id: s.url for s in report.sources if s.cited},
        "stages": [st.model_dump() for st in report.stages],
        "notes": report.notes,
    }
    return json.dumps(payload, indent=2, ensure_ascii=False)


def export_pdf(report: ResearchReport) -> bytes:
    """Render a branded paginated PDF from a ResearchReport."""
    source_dicts = [s.model_dump() for s in report.sources]
    linked_answer = link_citations(report.answer_markdown, source_dicts)
    result_dict = {
        "title": report.title,
        "answer": linked_answer,
        "depth": report.depth,
        "mode": report.mode,
        "generated_at": report.generated_at,
        "rounds_executed": report.rounds_executed,
        "sources": source_dicts,
        "clusters": [c.model_dump() for c in report.topic_breakdown],
        "gaps_and_limitations": report.gaps_and_limitations,
        "note": " ".join(report.notes) if report.notes else None,
    }
    return make_report_pdf(report.question, result_dict)
