import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Zap,
  Compass,
  Layers,
  ShieldCheck,
  GitBranch,
  FileDown,
  Search,
  Terminal,
  Check,
} from 'lucide-react';
import { LogoMark } from '../components/Logo';

const MODES = [
  {
    title: 'Quick Answer',
    badge: 'Fast Focus',
    icon: Zap,
    accent: 'text-tealaccent-300 border-tealaccent-500/35 bg-tealaccent-500/10',
    description:
      'Designed for direct, focused questions. Skips heavy page crawling when unnecessary and returns a concise, cited answer.',
    details: [
      '1 direct Tavily search (no planning call)',
      '1 concise cited Gemini response',
      'No page crawling or extra rounds',
    ],
  },
  {
    title: 'Standard Research',
    badge: 'Balanced Depth',
    icon: Compass,
    accent: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
    description:
      'For everyday investigations that need real source reading, structured findings, and transparent limitations.',
    details: [
      'Sub-question planning (up to 2 queries)',
      'Concurrent HTTPX page extraction (max 5)',
      'Evidence coverage & citation mapping',
    ],
  },
  {
    title: 'Deep Research',
    badge: 'Iterative Engine',
    icon: Layers,
    accent: 'text-brass-300 border-brass-400/35 bg-brass-400/10',
    description:
      'Adaptive planning paired with gap detection and up to two additional targeted search rounds to resolve missing angles.',
    details: [
      'Adaptive objective & sub-question planner',
      'Up to +2 gap-driven research rounds',
      'TF-IDF / K-Means grouping & conflict cues',
    ],
  },
];

const CAPABILITIES = [
  {
    icon: Search,
    title: 'Adaptive Search Planning',
    text: 'Breaks complex prompts into distinct sub-questions and focused Tavily queries before issuing web requests.',
  },
  {
    icon: ShieldCheck,
    title: 'Source Intelligence',
    text: 'Normalizes URLs, removes duplicate and near-duplicate snippets, labels fetched pages vs snippets, and flags numeric discrepancies.',
  },
  {
    icon: GitBranch,
    title: 'Bounded Iterative Rounds',
    text: 'Evaluates coverage after Round 1 and triggers targeted follow-up searches only when material evidence gaps remain.',
  },
  {
    icon: Terminal,
    title: 'FastMCP Tool Compatibility',
    text: 'Preserves the six standalone FastMCP tools so MCP-compatible clients can invoke planning, search, extraction, and clustering directly.',
  },
  {
    icon: FileDown,
    title: 'Multi-Format Exports',
    text: 'Generate branded paginated PDF reports, clean Markdown documents, or structured JSON payloads from actual run outputs.',
  },
  {
    icon: Compass,
    title: 'Transparent Progress',
    text: 'Streams real backend stages over Server-Sent Events with actual counts and durations — never fake progress percentages.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', name: 'Plan', desc: 'Decompose query' },
  { step: '02', name: 'Search', desc: 'Tavily discovery' },
  { step: '03', name: 'Extract', desc: 'HTTPX + BS4' },
  { step: '04', name: 'Evaluate', desc: 'Coverage & gaps' },
  { step: '05', name: 'Iterate', desc: 'Deep mode only' },
  { step: '06', name: 'Synthesize', desc: 'Cited report' },
];

export function HomePage() {
  return (
    <div className="rm-grid-bg">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-tealaccent-500/30 bg-tealaccent-500/8 px-3 py-1 font-mono text-[11px] font-medium text-tealaccent-300">
              <LogoMark size={16} />
              Evidence-Driven Research Platform
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Structured research built on{' '}
              <span className="text-tealaccent-400">traceable evidence</span>, not guesswork.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              ResearchMate AI plans your investigation, searches the live web, extracts readable
              content, evaluates coverage and information gaps, and delivers structured reports
              with verifiable source citations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/research" className="rm-btn-primary px-6 py-3 text-sm">
                Start Research
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how-it-works" className="rm-btn-secondary px-5 py-3 text-sm">
                See How It Works
              </Link>
            </div>
          </motion.div>

          {/* Architectural overview panel (honest pipeline preview, zero fake metrics) */}
          <motion.div
            initial={{ opacity: 0, y: 20, rotateY: -3 }}
            animate={{ opacity: 1, y: 0, rotateY: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            style={{ transformPerspective: 1200 }}
            className="lg:col-span-5"
          >
            <div className="rm-surface-elevated p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-700/45 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Execution Pipeline
                </span>
                <span className="rm-badge border-brass-400/35 bg-brass-400/10 text-brass-300">
                  Real SSE Stages
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {WORKFLOW_STEPS.map((item, idx) => (
                  <div
                    key={item.step}
                    className="flex items-center justify-between rounded-md border border-slate-700/40 bg-obsidian-950/65 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-tealaccent-400">
                        {item.step}
                      </span>
                      <span className="text-sm font-medium text-slate-100">{item.name}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {item.desc}
                    </span>
                    {idx === 4 && (
                      <span className="sr-only">Conditional on detected gaps</span>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-slate-800/80 pt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Outputs: PDF · Markdown · JSON</span>
                <span className="font-mono text-tealaccent-300">FastMCP ready</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Three Research Modes */}
      <section className="border-t border-slate-800/70 bg-obsidian-900/40 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-wider text-tealaccent-400">
              Research Modes
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
              Three distinct backend execution pipelines
            </h2>
            <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
              Each mode runs a different orchestration path tailored to the depth your question requires — not three labels pointing at one prompt.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {MODES.map((mode, idx) => {
              const Icon = mode.icon;
              return (
                <motion.div
                  key={mode.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="rm-surface flex flex-col p-6 transition-colors hover:border-tealaccent-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-700/60 bg-obsidian-950">
                      <Icon className="h-5 w-5 text-tealaccent-400" />
                    </div>
                    <span className={`rm-badge ${mode.accent}`}>{mode.badge}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-100">
                    {mode.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {mode.description}
                  </p>
                  <ul className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-300">
                    {mode.details.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tealaccent-400" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-wider text-brass-400">
            Engineering Foundation
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
            Built for verifiability, not hype
          </h2>
          <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
            Every retrieved source carries explicit provenance so you know whether a finding came from extracted webpage text or a search-result snippet.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="rm-surface p-5">
                <Icon className="h-5 w-5 text-tealaccent-400" />
                <h3 className="mt-3.5 font-display text-base font-semibold text-slate-100">
                  {cap.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  {cap.text}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 rm-surface-elevated flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-9">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-50">
              Ready to run an evidence-backed investigation?
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">
              Choose Quick, Standard, or Deep mode and watch each real backend stage execute live.
            </p>
          </div>
          <Link to="/research" className="rm-btn-primary shrink-0 px-6 py-3">
            Open Research Workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
