import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileDown,
  FileJson,
  FileText,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  ShieldAlert,
  BookOpen,
  ListChecks,
  Compass,
  Info,
} from 'lucide-react';
import type { ResearchReport, SourceItem } from '../types';
import { MarkdownBlock } from './MarkdownBlock';
import { exportReportFile } from '../services/api';
import { LogoMark } from './Logo';

interface ReportViewProps {
  report: ResearchReport;
  onNewResearch: () => void;
}

interface TocItem {
  id: string;
  label: string;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ReportView({ report, onNewResearch }: ReportViewProps) {
  const [copied, setCopied] = React.useState(false);
  const [exporting, setExporting] = React.useState<'pdf' | 'markdown' | 'json' | null>(null);
  const [exportError, setExportError] = React.useState<string | null>(null);
  const [expandedSources, setExpandedSources] = React.useState<Record<string, boolean>>({});
  const [highlightedSource, setHighlightedSource] = React.useState<string | null>(null);
  const [showLog, setShowLog] = React.useState(false);

  const hasStructuredSections = Boolean(
    report.sections.key_findings.length > 0 ||
      report.sections.detailed_analysis ||
      report.sections.supporting_evidence ||
      report.sections.conflicting_information ||
      report.sections.gaps_and_limitations ||
      report.sections.conclusion,
  );

  const tocItems: TocItem[] = React.useMemo(() => {
    const items: TocItem[] = [{ id: 'sec-summary', label: report.mode === 'quick' ? 'Direct Answer' : 'Executive Summary' }];
    if (report.sections.key_findings.length > 0) {
      items.push({ id: 'sec-findings', label: 'Key Findings' });
    }
    if (report.sections.detailed_analysis) {
      items.push({ id: 'sec-analysis', label: 'Detailed Analysis' });
    }
    if (report.topic_breakdown.length > 0) {
      items.push({ id: 'sec-topics', label: 'Topic Breakdown' });
    }
    if (report.evidence_evaluation.coverage.length > 0 || report.sections.supporting_evidence) {
      items.push({ id: 'sec-evidence', label: 'Supporting Evidence' });
    }
    if (report.sections.conflicting_information || report.evidence_evaluation.conflicts.length > 0) {
      items.push({ id: 'sec-conflicts', label: 'Conflicting Information' });
    }
    if (report.sections.gaps_and_limitations || report.gaps_and_limitations.length > 0) {
      items.push({ id: 'sec-gaps', label: 'Gaps & Limitations' });
    }
    if (report.sources.length > 0) {
      items.push({ id: 'sec-sources', label: `Sources (${report.sources.length})` });
    }
    return items;
  }, [report]);

  const handleCiteClick = (sourceId: string) => {
    setExpandedSources((prev) => ({ ...prev, [sourceId]: true }));
    setHighlightedSource(sourceId);
    const el = document.getElementById(`source-card-${sourceId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setHighlightedSource((prev) => (prev === sourceId ? null : prev));
    }, 2400);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report.answer_markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setExportError('Clipboard access was denied by the browser.');
    }
  };

  const handleExport = async (format: 'pdf' | 'markdown' | 'json') => {
    setExportError(null);
    setExporting(format);
    try {
      await exportReportFile(format, report);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(null);
    }
  };

  const toggleSource = (id: string) => {
    setExpandedSources((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const citedCount = report.sources.filter((s) => s.cited).length;
  const pageCount = report.sources.filter((s) => s.retrieved_as === 'page').length;

  const showToc = report.mode !== 'quick' && tocItems.length > 2;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18, rotateX: 1.5 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 1200 }}
      className={report.mode === 'quick' ? 'mx-auto max-w-4xl space-y-5' : 'space-y-6'}
    >
      {/* Report Header Card */}
      <header className="rm-surface-elevated overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-tealaccent-500 via-tealaccent-400/70 to-brass-400" />
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <LogoMark size={22} />
              <span className="rm-badge border-tealaccent-500/35 bg-tealaccent-500/10 text-tealaccent-300">
                {report.depth}
              </span>
              <span
                className={`rm-badge ${
                  report.status === 'completed'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-brass-400/35 bg-brass-400/10 text-brass-300'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {report.status === 'completed' ? 'Completed' : 'Partial Results'}
              </span>
              {report.mode === 'deep' && report.rounds_executed > 0 && (
                <span className="rm-badge border-slate-600/50 bg-obsidian-950/60 text-slate-300">
                  {report.rounds_executed} round{report.rounds_executed > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onNewResearch}
              className="rm-btn-ghost text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Research
            </button>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            {report.title}
          </h1>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500 mr-2">
              Query
            </span>
            {report.question}
          </p>

          {/* Grounded metadata bar */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-700/40 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              {formatDate(report.generated_at)} ({(report.elapsed_ms / 1000).toFixed(1)}s)
            </span>
            {report.searched && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-tealaccent-400" />
                  {report.sources.length} source{report.sources.length !== 1 ? 's' : ''} ({pageCount} fetched page{pageCount !== 1 ? 's' : ''})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-brass-400" />
                  {citedCount} cited inline
                </span>
              </>
            )}
          </div>

          {/* Export action toolbar */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="rm-btn-secondary py-2 px-3 text-xs"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-tealaccent-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Markdown'}
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport('pdf')}
              className="rm-btn-secondary py-2 px-3 text-xs"
            >
              <FileDown className="h-3.5 w-3.5 text-tealaccent-400" />
              {exporting === 'pdf' ? 'Exporting...' : 'PDF'}
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport('markdown')}
              className="rm-btn-secondary py-2 px-3 text-xs"
            >
              <FileText className="h-3.5 w-3.5 text-slate-300" />
              {exporting === 'markdown' ? 'Exporting...' : 'Markdown'}
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport('json')}
              className="rm-btn-secondary py-2 px-3 text-xs"
            >
              <FileJson className="h-3.5 w-3.5 text-brass-400" />
              {exporting === 'json' ? 'Exporting...' : 'JSON'}
            </button>
          </div>

          {exportError && (
            <div className="mt-3 rounded border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {exportError}
            </div>
          )}
        </div>
      </header>

      {/* Main layout: optional sticky TOC + report body */}
      <div className={showToc ? 'grid gap-6 lg:grid-cols-12' : 'space-y-5'}>
        {showToc && (
        <aside className="lg:col-span-3">
          <nav
            aria-label="Report table of contents"
            className="rm-surface p-4 lg:sticky lg:top-20"
          >
            <div className="mb-3 font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Contents
            </div>
            <ul className="space-y-1">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block rounded px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:bg-obsidian-800 hover:text-tealaccent-300"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            {report.stages.length > 0 && (
              <div className="mt-4 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setShowLog((prev) => !prev)}
                  className="flex w-full items-center justify-between text-xs text-slate-400 hover:text-slate-200"
                >
                  <span>Execution Log ({report.stages.length})</span>
                  {showLog ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                <AnimatePresence>
                  {showLog && (
                    <motion.ul
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2.5 space-y-2 overflow-hidden"
                    >
                      {report.stages.map((st, idx) => (
                        <li key={idx} className="text-[11px] leading-snug">
                          <div className="flex items-center justify-between text-slate-300">
                            <span className="font-medium truncate pr-2">{st.label}</span>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">
                              {(st.duration_ms / 1000).toFixed(1)}s
                            </span>
                          </div>
                          {st.detail && <p className="text-slate-500 mt-0.5">{st.detail}</p>}
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>
        </aside>
        )}

        {/* Report sections */}
        <div className={showToc ? 'min-w-0 space-y-5 lg:col-span-9' : 'min-w-0 space-y-5'}>
          {/* Section 1: Executive Summary / Direct Answer */}
          <section id="sec-summary" className="rm-surface scroll-mt-24 p-5 sm:p-7">
            <div className="mb-3 flex items-center gap-2 text-tealaccent-400">
              <Compass className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {report.mode === 'quick' ? 'Direct Answer' : 'Executive Summary'}
              </h2>
            </div>
            <MarkdownBlock
              content={
                hasStructuredSections
                  ? report.sections.executive_summary || report.answer_markdown
                  : report.answer_markdown
              }
              sources={report.sources}
              onCiteClick={handleCiteClick}
            />
          </section>

          {/* Section 2: Key Findings */}
          {report.sections.key_findings.length > 0 && (
            <section id="sec-findings" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <div className="mb-4 flex items-center gap-2 text-tealaccent-400">
                <ListChecks className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Key Findings
                </h2>
              </div>
              <ul className="divide-y divide-slate-800/80">
                {report.sections.key_findings.map((finding, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3.5 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-tealaccent-500/35 bg-tealaccent-500/12 font-mono text-[10px] font-semibold text-tealaccent-300">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 text-sm leading-relaxed">
                      <MarkdownBlock
                        content={finding}
                        sources={report.sources}
                        onCiteClick={handleCiteClick}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Section 3: Detailed Analysis */}
          {report.sections.detailed_analysis && (
            <section id="sec-analysis" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <h2 className="mb-4 font-display text-lg font-semibold text-slate-100">
                Detailed Analysis
              </h2>
              <MarkdownBlock
                content={report.sections.detailed_analysis}
                sources={report.sources}
                onCiteClick={handleCiteClick}
              />
            </section>
          )}

          {/* Section 4: Topic-wise Breakdown (TF-IDF / K-Means) */}
          {report.topic_breakdown.length > 0 && (
            <section id="sec-topics" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 text-tealaccent-400">
                  <Layers className="h-4 w-4" />
                  <h2 className="font-display text-lg font-semibold text-slate-100">
                    Topic-wise Breakdown
                  </h2>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  TF-IDF / K-Means Lexical Grouping
                </span>
              </div>
              <p className="mb-4 text-xs text-slate-400">
                Extracted text chunks grouped by shared vocabulary. These clusters assist navigation and are not independent semantic verification.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {report.topic_breakdown.map((cluster) => (
                  <div
                    key={cluster.cluster_id}
                    className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-slate-100">
                        {cluster.label}
                      </h3>
                      <span className="font-mono text-[10px] text-slate-500">
                        {cluster.chunk_count} chunk{cluster.chunk_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {cluster.keywords.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {cluster.keywords.slice(0, 6).map((kw) => (
                          <span
                            key={kw}
                            className="rounded border border-slate-700/60 bg-obsidian-850 px-1.5 py-0.5 font-mono text-[10px] text-tealaccent-300"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                    {cluster.summary && (
                      <p className="mt-2.5 text-xs text-slate-400 leading-relaxed line-clamp-4">
                        {cluster.summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section 5: Supporting Evidence & Sub-Question Coverage */}
          {(report.evidence_evaluation.coverage.length > 0 || report.sections.supporting_evidence) && (
            <section id="sec-evidence" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <div className="mb-4 flex items-center gap-2 text-tealaccent-400">
                <BookOpen className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Supporting Evidence
                </h2>
              </div>

              {report.sections.supporting_evidence && (
                <div className="mb-5">
                  <MarkdownBlock
                    content={report.sections.supporting_evidence}
                    sources={report.sources}
                    onCiteClick={handleCiteClick}
                  />
                </div>
              )}

              {report.evidence_evaluation.coverage.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-mono uppercase tracking-wider text-[11px]">
                      Sub-question Lexical Coverage
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Based on term overlap and source provenance (not a credibility score)
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {report.evidence_evaluation.coverage.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-sm font-medium text-slate-200">
                            {item.sub_question}
                          </span>
                          <span
                            className={`rm-badge ${
                              item.status === 'covered'
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                : item.status === 'partial'
                                  ? 'border-brass-400/35 bg-brass-400/10 text-brass-300'
                                  : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>
                            {item.page_source_count} fetched page{item.page_source_count !== 1 ? 's' : ''}
                          </span>
                          <span>
                            {item.snippet_only_count} snippet-only
                          </span>
                          <span className="font-mono">
                            {Math.round(item.term_coverage_ratio * 100)}% term match
                          </span>
                          {item.matched_source_ids.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {item.matched_source_ids.map((sid) => (
                                <button
                                  key={sid}
                                  type="button"
                                  onClick={() => handleCiteClick(sid)}
                                  className="rounded border border-tealaccent-500/35 bg-tealaccent-500/10 px-1.5 py-0.5 font-mono text-[10px] text-tealaccent-300 hover:bg-tealaccent-500/20"
                                >
                                  {sid}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-800">
                          <div
                            className={`h-full rounded-full ${
                              item.status === 'covered'
                                ? 'bg-tealaccent-400'
                                : item.status === 'partial'
                                  ? 'bg-brass-400'
                                  : 'bg-rose-500/80'
                            }`}
                            style={{ width: `${Math.min(100, Math.round(item.term_coverage_ratio * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {report.evidence_evaluation.duplicate_urls_removed +
                report.evidence_evaluation.near_duplicates_removed >
                0 && (
                <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Deduplication removed {report.evidence_evaluation.duplicate_urls_removed} duplicate URL(s) and{' '}
                  {report.evidence_evaluation.near_duplicates_removed} near-duplicate snippet(s).
                </p>
              )}
            </section>
          )}

          {/* Section 6: Conflicting Information */}
          {(report.sections.conflicting_information || report.evidence_evaluation.conflicts.length > 0) && (
            <section id="sec-conflicts" className="rm-surface scroll-mt-24 border-brass-400/25 p-5 sm:p-7">
              <div className="mb-4 flex items-center gap-2 text-brass-300">
                <ShieldAlert className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Conflicting Information &amp; Discrepancy Cues
                </h2>
              </div>
              {report.sections.conflicting_information && (
                <div className="mb-4">
                  <MarkdownBlock
                    content={report.sections.conflicting_information}
                    sources={report.sources}
                    onCiteClick={handleCiteClick}
                  />
                </div>
              )}
              {report.evidence_evaluation.conflicts.length > 0 && (
                <div className="space-y-3">
                  {report.evidence_evaluation.conflicts.map((cue, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-brass-400/25 bg-brass-400/5 p-4 text-xs"
                    >
                      <p className="text-brass-200 font-medium">{cue.note}</p>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <div className="rounded border border-slate-700/50 bg-obsidian-950/70 p-2.5">
                          <button
                            type="button"
                            onClick={() => handleCiteClick(cue.source_a_id)}
                            className="font-mono text-[10px] font-semibold text-tealaccent-300 hover:underline"
                          >
                            {cue.source_a_id}
                          </button>
                          <p className="mt-1 text-slate-300 leading-relaxed">
                            “{cue.source_a_excerpt}”
                          </p>
                        </div>
                        <div className="rounded border border-slate-700/50 bg-obsidian-950/70 p-2.5">
                          <button
                            type="button"
                            onClick={() => handleCiteClick(cue.source_b_id)}
                            className="font-mono text-[10px] font-semibold text-tealaccent-300 hover:underline"
                          >
                            {cue.source_b_id}
                          </button>
                          <p className="mt-1 text-slate-300 leading-relaxed">
                            “{cue.source_b_excerpt}”
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Section 7: Research Gaps & Limitations */}
          {(report.sections.gaps_and_limitations || report.gaps_and_limitations.length > 0 || report.sections.conclusion) && (
            <section id="sec-gaps" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <div className="mb-4 flex items-center gap-2 text-brass-400">
                <AlertTriangle className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Research Gaps &amp; Limitations
                </h2>
              </div>
              {report.sections.gaps_and_limitations && (
                <MarkdownBlock
                  content={report.sections.gaps_and_limitations}
                  sources={report.sources}
                  onCiteClick={handleCiteClick}
                />
              )}
              {report.gaps_and_limitations.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
                  {report.gaps_and_limitations.map((gap, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass-400" />
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              )}
              {report.sections.conclusion && (
                <div className="mt-5 border-t border-slate-800/80 pt-5">
                  <h3 className="font-display text-base font-semibold text-slate-100 mb-2">
                    Conclusion
                  </h3>
                  <MarkdownBlock
                    content={report.sections.conclusion}
                    sources={report.sources}
                    onCiteClick={handleCiteClick}
                  />
                </div>
              )}
            </section>
          )}

          {/* Section 8: Sources & References */}
          {report.sources.length > 0 && (
            <section id="sec-sources" className="rm-surface scroll-mt-24 p-5 sm:p-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Sources &amp; References
                </h2>
                <span className="text-xs text-slate-400">
                  Click any card to inspect extracted provenance
                </span>
              </div>

              <div className="space-y-2.5">
                {report.sources.map((src: SourceItem) => {
                  const isExpanded = Boolean(expandedSources[src.id]);
                  const isHighlighted = highlightedSource === src.id;
                  const num = src.id.replace(/^S/, '');

                  return (
                    <div
                      key={src.id}
                      id={`source-card-${src.id}`}
                      className={`rounded-md border transition-all ${
                        isHighlighted
                          ? 'border-tealaccent-400 bg-tealaccent-500/10 ring-1 ring-tealaccent-400/40'
                          : 'border-slate-700/45 bg-obsidian-950/60 hover:border-slate-600/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSource(src.id)}
                        className="flex w-full items-start gap-3 p-3.5 text-left"
                        aria-expanded={isExpanded}
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-tealaccent-500/40 bg-tealaccent-500/12 font-mono text-[11px] font-semibold text-tealaccent-300">
                          {num}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm text-slate-100 break-words">
                              {src.title}
                            </span>
                            {src.cited && (
                              <span className="rm-badge border-tealaccent-500/30 bg-tealaccent-500/10 text-tealaccent-300 text-[10px]">
                                cited
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                            <span className="font-mono">{src.domain || 'web'}</span>
                            <span
                              className={
                                src.retrieved_as === 'page'
                                  ? 'text-emerald-300'
                                  : 'text-brass-300'
                              }
                            >
                              {src.retrieved_as === 'page'
                                ? 'Fetched page content'
                                : 'Search snippet only'}
                            </span>
                            {src.publisher && <span>{src.publisher}</span>}
                            {src.published_date && <span>{src.published_date}</span>}
                          </div>
                        </div>
                        <div className="mt-1 shrink-0 text-slate-500">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </div>
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18 }}
                            className="overflow-hidden border-t border-slate-800/80"
                          >
                            <div className="space-y-3 p-3.5 text-xs">
                              {(src.content || src.snippet) && (
                                <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                                  {(src.content || src.snippet).slice(0, 900)}
                                  {(src.content || src.snippet).length > 900 ? '…' : ''}
                                </p>
                              )}
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-tealaccent-300 hover:text-tealaccent-200 break-all"
                              >
                                {src.url}
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </motion.article>
  );
}
