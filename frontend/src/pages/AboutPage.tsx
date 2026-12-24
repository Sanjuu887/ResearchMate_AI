import { ExternalLink, AlertTriangle, Code2, Cpu, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/Logo';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-10">
      <div>
        <Logo size={38} subtitle="Engineering Overview" />
        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          About ResearchMate AI
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-300">
          ResearchMate AI is an evidence-driven AI research platform designed to turn open-ended
          questions into structured, citation-backed reports. Instead of relying on ungrounded model
          recall, it plans focused web searches, extracts readable page content, evaluates source
          coverage and potential gaps, and links factual claims back to retrieved URLs.
        </p>
      </div>

      <section className="rm-surface p-6 space-y-3">
        <div className="flex items-center gap-2 text-tealaccent-400">
          <Cpu className="h-4 w-4" />
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Honest Architecture Description
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-300">
          ResearchMate AI is a single orchestrated research pipeline with agent-like planning,
          tool selection, evidence evaluation, and bounded iterative search in Deep Research mode
          (up to two additional rounds). It is <strong>not</strong> marketed as a fully autonomous
          multi-agent swarm. All external tool calls, search counts, extracted chunk counts, and
          time limits are explicitly bounded in code.
        </p>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <div className="rm-surface p-5">
          <ShieldCheck className="h-5 w-5 text-tealaccent-400" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
            Core Capabilities
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
            <li>• Three distinct modes: Quick, Standard, Deep</li>
            <li>• Adaptive sub-question &amp; search query planning</li>
            <li>• URL normalization &amp; duplicate/near-duplicate filtering</li>
            <li>• Sub-question lexical coverage &amp; gap detection</li>
            <li>• Branded PDF, Markdown, and JSON report exports</li>
            <li>• Six standalone FastMCP tools for MCP clients</li>
          </ul>
        </div>

        <div className="rm-surface p-5">
          <Code2 className="h-5 w-5 text-brass-400" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
            Technology Stack
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
            <li>• Frontend: React, TypeScript, Vite, Tailwind CSS</li>
            <li>• Backend API: FastAPI, Pydantic, Uvicorn, SSE</li>
            <li>• AI &amp; Search: Google Gemini, Tavily Search API</li>
            <li>• Extraction: Async HTTPX, BeautifulSoup4</li>
            <li>• Grouping: Pure-Python TF-IDF + K-Means</li>
            <li>• Exports &amp; Protocol: ReportLab, FastMCP</li>
          </ul>
        </div>
      </section>

      <section className="rm-surface border-brass-400/25 p-6 space-y-3">
        <div className="flex items-center gap-2 text-brass-300">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Known Limitations
          </h2>
        </div>
        <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <li>
            • Answer accuracy depends on external search coverage, webpage accessibility, and the configured Gemini model. Verify high-stakes claims directly against linked sources.
          </li>
          <li>
            • Some websites block automated HTTPX requests or rely on client-side JavaScript rendering; in those cases, only search-result snippets are retained and explicitly labeled.
          </li>
          <li>
            • TF-IDF / K-Means topic grouping identifies shared vocabulary, not deep semantic relationships.
          </li>
          <li>
            • Conflict cues and sub-question coverage use transparent lexical heuristics rather than automated factual adjudication or invented credibility percentages.
          </li>
          <li>
            • Completed report storage uses a bounded in-memory cache rather than a persistent database, keeping deployment lightweight with zero external infrastructure dependencies.
          </li>
        </ul>
      </section>

      <section className="rm-surface-elevated flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Open Source Repository
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Inspect the source code, tests, FastMCP tools, and deployment configuration under the MIT License.
          </p>
        </div>
        <a
          href="https://github.com/Sanjuu887/ResearchMate_AI"
          target="_blank"
          rel="noopener noreferrer"
          className="rm-btn-secondary shrink-0"
        >
          View on GitHub
          <ExternalLink className="h-4 w-4" />
        </a>
      </section>
    </div>
  );
}
