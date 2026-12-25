import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Zap, Compass, Layers } from 'lucide-react';

const STEPS = [
  {
    number: '1',
    title: 'Understand & Plan',
    text: 'In Quick mode, your question goes straight to search. In Standard and Deep modes, Gemini breaks it into focused sub-questions and targeted search queries.',
  },
  {
    number: '2',
    title: 'Search the Web',
    text: 'Tavily searches for relevant, current sources. Duplicate URLs and near-duplicate snippets are filtered out automatically.',
  },
  {
    number: '3',
    title: 'Read Pages (Standard & Deep)',
    text: 'HTTPX fetches the top selected web pages and extracts readable text, falling back to labeled search snippets if a page cannot be opened.',
  },
  {
    number: '4',
    title: 'Check Gaps & Iterate (Deep Only)',
    text: 'The research engine checks which sub-questions still lack support and runs up to two extra targeted search rounds when needed.',
  },
  {
    number: '5',
    title: 'Write a Cited Answer',
    text: 'Gemini writes a clean response sized to your question using only the collected evidence, linking claims back to exact retrieved sources.',
  },
];

const MODES = [
  {
    name: 'Quick Answer',
    icon: Zap,
    summary: '1 web search + 1 concise Gemini answer. No page crawling or planning overhead.',
    bestFor: 'Fast factual lookups and simple questions.',
  },
  {
    name: 'Standard Research',
    icon: Compass,
    summary: 'Focused sub-questions, up to 5 sources with page reading, and clear structured findings.',
    bestFor: 'Everyday comparisons and balanced explanations.',
  },
  {
    name: 'Deep Research',
    icon: Layers,
    summary: 'Adaptive planning, up to 8 sources, evidence coverage checks, topic grouping, and up to 2 follow-up rounds.',
    bestFor: 'Complex questions that benefit from thorough evidence.',
  },
];

const TOOLS = [
  {
    name: 'Research Engine',
    role: 'Coordinates planning, searching, reading, gap checks, time limits, and final report assembly for all three modes.',
  },
  {
    name: 'Gemini',
    role: 'Plans sub-questions for Standard and Deep modes, writes follow-up queries when gaps appear, and synthesizes the cited answer with retry and optional model fallback.',
  },
  {
    name: 'Tavily',
    role: 'Finds relevant web pages and search snippets. Recent identical searches are cached briefly to stay fast and avoid repeat calls.',
  },
  {
    name: 'HTTPX',
    role: 'Downloads selected web pages asynchronously (up to 1.5 MB each) so the app reads actual page text instead of relying only on snippets.',
  },
  {
    name: 'FastMCP',
    role: 'Exposes the six core research tools over MCP so compatible external clients can call them directly alongside the web app.',
  },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-12">
      {/* Intro */}
      <header className="space-y-3">
        <span className="font-mono text-xs uppercase tracking-wider text-tealaccent-400">
          How It Works
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          Simple, evidence-first research
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-slate-300">
          ResearchMate AI answers questions by finding real sources first, reading what is
          accessible, and writing only what the evidence supports. Every mode stays bounded
          so requests finish reliably.
        </p>
      </header>

      {/* Clean Step-by-Step Flow */}
      <section aria-labelledby="workflow-heading" className="rm-surface-elevated p-6 sm:p-8">
        <h2 id="workflow-heading" className="font-display text-xl font-semibold text-slate-100">
          Research Flow
        </h2>
        <ol className="mt-6 space-y-2">
          {STEPS.map((step, idx) => (
            <li key={step.number}>
              <div className="flex items-start gap-4 rounded-md border border-slate-700/45 bg-obsidian-950/60 p-4">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-tealaccent-500/40 bg-tealaccent-500/12 font-mono text-xs font-semibold text-tealaccent-300">
                  {step.number}
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{step.text}</p>
                </div>
              </div>
              {idx < STEPS.length - 1 && (
                <div className="flex justify-center py-1 text-slate-600" aria-hidden="true">
                  <ArrowDown className="h-4 w-4" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Three Modes Compared Simply */}
      <section aria-labelledby="modes-heading" className="space-y-4">
        <h2 id="modes-heading" className="font-display text-xl font-semibold text-slate-100">
          How the three modes differ
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            return (
              <div key={mode.name} className="rm-surface p-5">
                <Icon className="h-4 w-4 text-tealaccent-400" />
                <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
                  {mode.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{mode.summary}</p>
                <p className="mt-3 border-t border-slate-800 pt-2.5 text-xs text-slate-400">
                  {mode.bestFor}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Components */}
      <section aria-labelledby="components-heading" className="rm-surface overflow-hidden">
        <div className="border-b border-slate-700/40 px-6 py-4">
          <h2 id="components-heading" className="font-display text-lg font-semibold text-slate-100">
            What each component does
          </h2>
        </div>
        <dl className="divide-y divide-slate-800/80">
          {TOOLS.map((tool) => (
            <div key={tool.name} className="grid gap-1.5 px-6 py-4 sm:grid-cols-12 sm:gap-4">
              <dt className="font-display text-sm font-semibold text-tealaccent-300 sm:col-span-3">
                {tool.name}
              </dt>
              <dd className="text-sm leading-relaxed text-slate-300 sm:col-span-9">{tool.role}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex items-center justify-between border-t border-slate-800/80 pt-6">
        <p className="text-xs text-slate-400">
          Reports export cleanly to PDF, Markdown, or JSON from any completed run.
        </p>
        <Link to="/research" className="rm-btn-primary text-xs shrink-0">
          Start Research
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
