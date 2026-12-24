import React from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Search,
  Globe,
  Layers,
  ShieldCheck,
  RefreshCw,
  FileText,
  Terminal,
  FileDown,
  ArrowDown,
  ArrowRight,
} from 'lucide-react';
import type { ResearchMode } from '../types';

interface LifecycleItem {
  letter: string;
  title: string;
  status: 'Preserved Core' | 'Enhanced / New';
  tech: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  modes: ResearchMode[];
}

const LIFECYCLE: LifecycleItem[] = [
  {
    letter: 'A',
    title: 'Query Understanding',
    status: 'Preserved Core',
    tech: 'researchmate.py · Gemini API',
    icon: Compass,
    summary:
      'Validates input length, handles simple greetings locally without calling an LLM, and determines whether current web evidence is required.',
    modes: ['quick', 'standard', 'deep'],
  },
  {
    letter: 'B',
    title: 'Adaptive Research Planning',
    status: 'Enhanced / New',
    tech: 'backend/research/engine.py · Gemini JSON Mode',
    icon: Compass,
    summary:
      'Quick mode generates a single focused query. Standard and Deep modes extract a structured objective, research dimensions, non-redundant sub-questions, and targeted web search queries.',
    modes: ['quick', 'standard', 'deep'],
  },
  {
    letter: 'C',
    title: 'Web Search',
    status: 'Preserved Core',
    tech: 'server.py (search_web) · Tavily Search API · TTLCache',
    icon: Search,
    summary:
      'Executes focused Tavily searches with Bearer authentication, transient error retries, and a bounded in-memory TTL cache to avoid duplicate API spend.',
    modes: ['quick', 'standard', 'deep'],
  },
  {
    letter: 'D',
    title: 'Content Extraction',
    status: 'Preserved Core',
    tech: 'server.py (fetch_and_chunk) · HTTPX · BeautifulSoup4',
    icon: Globe,
    summary:
      'Asynchronously fetches selected HTTP(S) pages (size-limited to 1.5 MB), strips navigation/scripts/boilerplate, and falls back to labeled search-result snippets when pages cannot be read.',
    modes: ['standard', 'deep'],
  },
  {
    letter: 'E',
    title: 'Text Processing',
    status: 'Preserved Core',
    tech: 'server.py (cluster_findings) · Pure-Python TF-IDF & K-Means',
    icon: Layers,
    summary:
      'Splits extracted webpages into overlapping word chunks. In Deep Research, pure-Python TF-IDF vectorization and K-Means clustering group chunks by shared vocabulary.',
    modes: ['deep'],
  },
  {
    letter: 'F',
    title: 'Evidence Evaluation',
    status: 'Enhanced / New',
    tech: 'backend/research/intelligence.py',
    icon: ShieldCheck,
    summary:
      'Normalizes URLs, counts removed duplicate URLs and near-duplicate snippets, checks lexical coverage per sub-question, tracks page vs snippet provenance, and surfaces heuristic discrepancy cues (numeric/polarity differences) for reader verification.',
    modes: ['standard', 'deep'],
  },
  {
    letter: 'G',
    title: 'Iterative Research',
    status: 'Enhanced / New',
    tech: 'backend/research/engine.py',
    icon: RefreshCw,
    summary:
      'Deep Research evaluates uncovered or weakly supported sub-questions after Round 1 and triggers targeted follow-up searches for up to 2 additional rounds within strict search-count and time budgets.',
    modes: ['deep'],
  },
  {
    letter: 'H',
    title: 'Research Synthesis',
    status: 'Enhanced / New',
    tech: 'researchmate.py · backend/research/engine.py · Gemini API',
    icon: FileText,
    summary:
      'Synthesizes mode-specific Markdown reports grounded strictly in collected evidence with inline [S#] citation markers. Splits output into structured sections for the UI without losing any source text.',
    modes: ['quick', 'standard', 'deep'],
  },
  {
    letter: 'I',
    title: 'MCP Integration',
    status: 'Preserved Core',
    tech: 'server.py · FastMCP (Streamable HTTP)',
    icon: Terminal,
    summary:
      'Exposes all six core research tools (plan_research, search_web, fetch_and_chunk, cluster_findings, generate_answer, generate_report) independently to compatible MCP clients. The web API invokes these same functions in-process.',
    modes: ['quick', 'standard', 'deep'],
  },
  {
    letter: 'J',
    title: 'Report Export',
    status: 'Enhanced / New',
    tech: 'report_exports.py (ReportLab) · backend/exports/service.py',
    icon: FileDown,
    summary:
      'Exports completed reports to branded paginated PDFs (with Page X of Y numbering, tables, and clickable references), clean Markdown files, and full structured JSON payloads.',
    modes: ['quick', 'standard', 'deep'],
  },
];

const TECH_MATRIX = [
  { layer: 'Frontend UI', tech: 'React 18, TypeScript, Vite, Tailwind CSS, Framer Motion', status: 'New' },
  { layer: 'Web API Layer', tech: 'FastAPI, Pydantic, Server-Sent Events (SSE), Uvicorn', status: 'New' },
  { layer: 'Research Engine', tech: 'Adaptive Planner, Gap Detector, Iterative Loop, Evidence Intelligence', status: 'Enhanced' },
  { layer: 'LLM & Search', tech: 'Google Gemini (google-genai SDK), Tavily Search API', status: 'Preserved' },
  { layer: 'Extraction & NLP', tech: 'HTTPX Async, BeautifulSoup4, Pure-Python TF-IDF / K-Means', status: 'Preserved' },
  { layer: 'Tool Protocol', tech: 'FastMCP server (6 tools over Streamable HTTP)', status: 'Preserved' },
  { layer: 'Report Exports', tech: 'ReportLab branded PDF, structured Markdown & JSON', status: 'Enhanced' },
  { layer: 'Legacy UI', tech: 'Streamlit app.py preserved for backwards compatibility', status: 'Preserved' },
];

export function HowItWorksPage() {
  const [selectedMode, setSelectedMode] = React.useState<ResearchMode>('deep');

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-14">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="font-mono text-xs uppercase tracking-wider text-tealaccent-400">
          System Architecture
        </span>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          How ResearchMate AI actually works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-300">
          No black-box magic or fabricated claims. This page maps directly to the live codebase — showing what happens from query submission to cited report export, and separating preserved core modules from newly built engineering layers.
        </p>
      </div>

      {/* Accurate Architecture Diagram */}
      <section className="rm-surface-elevated p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Architecture Diagram
          </h2>
          <span className="font-mono text-[11px] text-slate-400">
            Single deployable FastAPI + React service · Independent FastMCP server
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-11 items-center">
          {/* Layer 1: Client */}
          <div className="lg:col-span-2 rounded-lg border border-tealaccent-500/40 bg-obsidian-950/90 p-4 text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-tealaccent-400">Frontend</div>
            <div className="mt-1 font-display text-sm font-semibold text-slate-100">React + Vite</div>
            <div className="mt-1 text-[11px] text-slate-400">TypeScript · Tailwind · Framer Motion</div>
          </div>

          <div className="flex justify-center lg:col-span-1 text-tealaccent-400">
            <ArrowRight className="hidden h-5 w-5 lg:block" />
            <ArrowDown className="h-5 w-5 lg:hidden" />
          </div>

          {/* Layer 2: FastAPI */}
          <div className="lg:col-span-2 rounded-lg border border-sky-500/40 bg-obsidian-950/90 p-4 text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">API Layer</div>
            <div className="mt-1 font-display text-sm font-semibold text-slate-100">FastAPI</div>
            <div className="mt-1 text-[11px] text-slate-400">REST · SSE Stream · In-Memory Store</div>
          </div>

          <div className="flex justify-center lg:col-span-1 text-tealaccent-400">
            <ArrowRight className="hidden h-5 w-5 lg:block" />
            <ArrowDown className="h-5 w-5 lg:hidden" />
          </div>

          {/* Layer 3: Engine */}
          <div className="lg:col-span-2 rounded-lg border border-brass-400/45 bg-obsidian-950/90 p-4 text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-brass-300">Orchestration</div>
            <div className="mt-1 font-display text-sm font-semibold text-slate-100">Research Engine</div>
            <div className="mt-1 text-[11px] text-slate-400">Planner · Gap Loop · Intelligence</div>
          </div>

          <div className="flex justify-center lg:col-span-1 text-tealaccent-400">
            <ArrowRight className="hidden h-5 w-5 lg:block" />
            <ArrowDown className="h-5 w-5 lg:hidden" />
          </div>

          {/* Layer 4: Core Tools & Providers */}
          <div className="lg:col-span-2 space-y-2">
            <div className="rounded-md border border-slate-700/60 bg-obsidian-900 p-2.5 text-center text-xs text-slate-200">
              <strong className="block font-display">Gemini API</strong>
              <span className="text-[10px] text-slate-400">Plan & Synthesize</span>
            </div>
            <div className="rounded-md border border-slate-700/60 bg-obsidian-900 p-2.5 text-center text-xs text-slate-200">
              <strong className="block font-display">Tavily + HTTPX</strong>
              <span className="text-[10px] text-slate-400">Search & Extract</span>
            </div>
            <div className="rounded-md border border-slate-700/60 bg-obsidian-900 p-2.5 text-center text-xs text-slate-200">
              <strong className="block font-display">TF-IDF / K-Means</strong>
              <span className="text-[10px] text-slate-400">Lexical Topics</span>
            </div>
          </div>
        </div>

        {/* Secondary row: Exports + MCP */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 border-t border-slate-800/80 pt-5">
          <div className="rounded-md border border-slate-700/45 bg-obsidian-950/60 p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-tealaccent-400">Export Service</div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              <code className="font-mono text-tealaccent-300">backend/exports/service.py</code> and{' '}
              <code className="font-mono text-tealaccent-300">report_exports.py</code> convert any completed report into PDF (ReportLab), Markdown, or JSON.
            </p>
          </div>
          <div className="rounded-md border border-slate-700/45 bg-obsidian-950/60 p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-brass-300">Standalone FastMCP Server</div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              <code className="font-mono text-brass-200">server.py</code> exposes the 6 preserved MCP tools over Streamable HTTP for external MCP clients without changing the web API.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Mode Flow Filter */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-100">
              Research Execution Lifecycle (A–J)
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a mode below to highlight which stages execute during that pipeline.
            </p>
          </div>
          <div className="inline-flex rounded-md border border-slate-700/60 bg-obsidian-900 p-1">
            {(['quick', 'standard', 'deep'] as ResearchMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMode(m)}
                className={`rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  selectedMode === m
                    ? 'bg-tealaccent-500 text-obsidian-950 font-semibold'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {LIFECYCLE.map((item, idx) => {
            const active = item.modes.includes(selectedMode);
            const Icon = item.icon;
            return (
              <motion.div
                key={item.letter}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.25, delay: (idx % 4) * 0.04 }}
                className={`rounded-lg border p-5 transition-all ${
                  active
                    ? 'border-slate-700/60 bg-obsidian-900/90'
                    : 'border-slate-800/60 bg-obsidian-950/40 opacity-45'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded border border-tealaccent-500/35 bg-tealaccent-500/12 font-mono text-xs font-semibold text-tealaccent-300">
                      {item.letter}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" />
                    <h3 className="font-display text-base font-semibold text-slate-100">
                      {item.title}
                    </h3>
                  </div>
                  <span
                    className={`rm-badge text-[10px] shrink-0 ${
                      item.status === 'Preserved Core'
                        ? 'border-slate-600/60 bg-obsidian-950 text-slate-300'
                        : 'border-brass-400/35 bg-brass-400/10 text-brass-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {item.summary}
                </p>
                <div className="mt-3 font-mono text-[11px] text-tealaccent-400/90">
                  {item.tech}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Technology Responsibility Matrix */}
      <section className="rm-surface overflow-hidden">
        <div className="border-b border-slate-700/40 px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Technology Stack &amp; Implementation Status
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-obsidian-950/70 text-xs uppercase tracking-wider text-slate-400 font-mono">
              <tr>
                <th className="px-5 py-3">Layer</th>
                <th className="px-5 py-3">Technologies</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {TECH_MATRIX.map((row) => (
                <tr key={row.layer} className="hover:bg-obsidian-800/35">
                  <td className="px-5 py-3 font-medium text-slate-100 whitespace-nowrap">
                    {row.layer}
                  </td>
                  <td className="px-5 py-3 text-slate-300">{row.tech}</td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <span
                      className={`rm-badge ${
                        row.status === 'New'
                          ? 'border-tealaccent-500/35 bg-tealaccent-500/10 text-tealaccent-300'
                          : row.status === 'Enhanced'
                            ? 'border-brass-400/35 bg-brass-400/10 text-brass-300'
                            : 'border-slate-600/60 bg-obsidian-950 text-slate-300'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
