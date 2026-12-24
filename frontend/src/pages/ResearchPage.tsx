import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Compass, Layers, ArrowRight, AlertCircle, MessageSquare } from 'lucide-react';
import type {
  ConversationTurn,
  EvidenceEvaluation,
  HealthResponse,
  ResearchMode,
  ResearchPlan,
  ResearchReport,
  StreamEvent,
} from '../types';
import { runResearchStream } from '../services/api';
import { LiveExecutionPanel, type StageState } from '../components/LiveExecutionPanel';
import { ReportView } from '../components/ReportView';

interface ResearchPageProps {
  health: HealthResponse | null;
  healthError: boolean;
}

const MODE_OPTIONS: Array<{
  id: ResearchMode;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'quick',
    label: 'Quick Answer',
    subtitle: 'Fast focused lookup',
    icon: Zap,
  },
  {
    id: 'standard',
    label: 'Standard Research',
    subtitle: 'Multi-source analysis',
    icon: Compass,
  },
  {
    id: 'deep',
    label: 'Deep Research',
    subtitle: 'Iterative gap-driven',
    icon: Layers,
  },
];

const STARTER_PROMPTS = [
  'Compare solid-state battery commercialization timelines and technical bottlenecks',
  'What are the measured grid-storage costs of lithium iron phosphate vs sodium-ion?',
  'Summarize recent peer-reviewed evidence on heat pump efficiency in cold climates',
];

function initialStagesForMode(mode: ResearchMode): StageState[] {
  const base: StageState[] = [
    { id: 'understand', label: 'Understanding the query', status: 'pending' },
    { id: 'plan', label: 'Creating research plan', status: 'pending' },
    { id: 'search', label: 'Searching the web', status: 'pending' },
  ];
  if (mode === 'standard') {
    base.push(
      { id: 'fetch', label: 'Extracting webpage content', status: 'pending' },
      { id: 'evaluate', label: 'Evaluating evidence', status: 'pending' },
    );
  } else if (mode === 'deep') {
    base.push(
      { id: 'fetch', label: 'Extracting webpage content', status: 'pending' },
      { id: 'evaluate', label: 'Evaluating evidence', status: 'pending' },
      { id: 'gap', label: 'Detecting research gaps & follow-ups', status: 'pending' },
      { id: 'topics', label: 'Organizing research topics', status: 'pending' },
    );
  }
  base.push({ id: 'synthesize', label: 'Generating final report', status: 'pending' });
  return base;
}

export function ResearchPage({ health, healthError }: ResearchPageProps) {
  const [question, setQuestion] = React.useState('');
  const [mode, setMode] = React.useState<ResearchMode>('standard');
  const [history, setHistory] = React.useState<ConversationTurn[]>([]);
  const [useContext, setUseContext] = React.useState(false);

  const [isRunning, setIsRunning] = React.useState(false);
  const [stages, setStages] = React.useState<StageState[]>(initialStagesForMode('standard'));
  const [plan, setPlan] = React.useState<ResearchPlan | null>(null);
  const [currentRound, setCurrentRound] = React.useState(0);
  const [rawResultsCount, setRawResultsCount] = React.useState(0);
  const [selectedSourceCount, setSelectedSourceCount] = React.useState(0);
  const [chunksCount, setChunksCount] = React.useState(0);
  const [followupQueries, setFollowupQueries] = React.useState<string[]>([]);
  const [evaluation, setEvaluation] = React.useState<EvidenceEvaluation | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [report, setReport] = React.useState<ResearchReport | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const timerRef = React.useRef<number | null>(null);
  const startTimeRef = React.useRef<number>(0);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  React.useEffect(() => {
    return () => {
      stopTimer();
      abortRef.current?.abort();
    };
  }, []);

  const maxRounds =
    mode === 'deep'
      ? 1 + (health?.modes?.deep?.max_additional_rounds ?? 2)
      : 1;

  const updateStage = (
    stageId: string,
    patch: Partial<StageState>,
  ) => {
    setStages((prev) =>
      prev.map((s) => (s.id === stageId ? { ...s, ...patch } : s)),
    );
  };

  const handleStreamEvent = (event: StreamEvent) => {
    if (event.type === 'stage' && event.stage) {
      const status =
        event.status === 'failed'
          ? 'warning'
          : (event.status ?? 'running');
      updateStage(event.stage, {
        status,
        label: event.label || undefined,
        detail: event.detail || undefined,
      });
      if (event.round) setCurrentRound(event.round);
    } else if (event.type === 'plan' && event.plan) {
      setPlan(event.plan);
      updateStage('understand', { status: 'completed' });
      updateStage('plan', {
        status: 'completed',
        detail: event.plan.needs_research
          ? `${event.plan.queries.length} focused quer${event.plan.queries.length === 1 ? 'y' : 'ies'} ready.`
          : 'No external web search required.',
      });
    } else if (event.type === 'search') {
      if (typeof event.raw_result_count === 'number') setRawResultsCount(event.raw_result_count);
      if (typeof event.selected_source_count === 'number') setSelectedSourceCount(event.selected_source_count);
      if (event.round) setCurrentRound(event.round);
      updateStage('search', {
        status: 'completed',
        detail: `Collected ${event.raw_result_count ?? 0} result(s); ${event.selected_source_count ?? 0} unique selected.`,
      });
    } else if (event.type === 'fetch') {
      if (typeof event.chunks_count === 'number') setChunksCount(event.chunks_count);
      updateStage('fetch', {
        status: 'completed',
        detail: `Extracted ${event.chunks_count ?? 0} chunk(s) from ${event.fetched_urls ?? 0} page(s).`,
      });
    } else if (event.type === 'evaluation' && event.evaluation) {
      setEvaluation(event.evaluation);
      updateStage('evaluate', {
        status: 'completed',
        detail: `${event.evaluation.fetched_page_count} fetched page(s), ${event.evaluation.snippet_only_count} snippet-only.`,
      });
    } else if (event.type === 'gap') {
      if (event.followup_queries) {
        setFollowupQueries((prev) => Array.from(new Set([...prev, ...event.followup_queries!])));
      }
      updateStage('gap', {
        status: 'completed',
        detail: event.followup_queries?.length
          ? `Triggered ${event.followup_queries.length} follow-up quer${event.followup_queries.length === 1 ? 'y' : 'ies'}.`
          : 'Gap check finished.',
      });
    } else if (event.type === 'topics') {
      updateStage('topics', {
        status: 'completed',
        detail: `Grouped into ${event.cluster_count ?? 0} lexical topic cluster(s).`,
      });
    }
  };

  const executeResearch = async (overrideQuestion?: string) => {
    const query = (overrideQuestion ?? question).trim();
    if (!query || isRunning) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setReport(null);
    setErrorMessage(null);
    setPlan(null);
    setCurrentRound(0);
    setRawResultsCount(0);
    setSelectedSourceCount(0);
    setChunksCount(0);
    setFollowupQueries([]);
    setEvaluation(null);
    setElapsedSeconds(0);
    setStages(initialStagesForMode(mode));
    setIsRunning(true);

    startTimeRef.current = performance.now();
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((performance.now() - startTimeRef.current) / 1000);
    }, 150);

    try {
      const completed = await runResearchStream(
        {
          question: query,
          mode,
          conversation_history: useContext ? history.slice(-6) : [],
        },
        handleStreamEvent,
        controller.signal,
      );
      if (completed) {
        setReport(completed);
        setHistory((prev) => [
          ...prev.slice(-6),
          { role: 'user', content: query },
          { role: 'assistant', content: completed.answer_markdown.slice(0, 1200) },
        ]);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage('Research run was stopped.');
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to complete research request.',
        );
      }
    } finally {
      stopTimer();
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    stopTimer();
    setIsRunning(false);
    setErrorMessage('Research run cancelled.');
  };

  const handleReset = () => {
    setReport(null);
    setErrorMessage(null);
    setStages(initialStagesForMode(mode));
    setQuestion('');
  };

  const keysMissing =
    health !== null && (!health.gemini_configured || !health.tavily_configured);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Warning banners only when genuinely applicable */}
      {(healthError || keysMissing) && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-brass-400/35 bg-brass-400/10 p-4 text-sm text-brass-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brass-400" />
          <div>
            {healthError ? (
              <>
                <strong>Backend API unreachable.</strong> Start the FastAPI server (
                <code className="font-mono text-xs">uvicorn backend.api.main:app --reload</code>
                ) to execute live research.
              </>
            ) : (
              <>
                <strong>Provider keys missing on backend:</strong>{' '}
                {!health?.gemini_configured && 'GEMINI_API_KEY '}
                {!health?.tavily_configured && 'TAVILY_API_KEY '}
                must be configured in <code className="font-mono text-xs">.env</code> or deployment environment variables.
              </>
            )}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {report ? (
          <motion.div
            key="report-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ReportView report={report} onNewResearch={handleReset} />
          </motion.div>
        ) : isRunning || errorMessage ? (
          <motion.div
            key="execution-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto max-w-4xl space-y-5"
          >
            <LiveExecutionPanel
              mode={mode}
              stages={stages}
              plan={plan}
              currentRound={currentRound}
              maxRounds={maxRounds}
              rawResultsCount={rawResultsCount}
              selectedSourceCount={selectedSourceCount}
              chunksCount={chunksCount}
              followupQueries={followupQueries}
              evaluation={evaluation}
              elapsedSeconds={elapsedSeconds}
              errorMessage={errorMessage}
              onCancel={handleCancel}
              onRetry={() => executeResearch()}
            />
            {errorMessage && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setIsRunning(false);
                  }}
                  className="rm-btn-ghost text-xs"
                >
                  Edit research query
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="composer-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="mx-auto max-w-4xl"
          >
            <div className="text-center mb-8">
              <span className="font-mono text-[11px] uppercase tracking-wider text-tealaccent-400">
                Research Workspace
              </span>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                What would you like to investigate?
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-sm text-slate-400">
                Select a research depth and enter your question. All answers rely on retrieved web evidence and explicit citations.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeResearch();
              }}
              className="rm-surface-elevated p-5 sm:p-7 space-y-5"
            >
              {/* Mode selector */}
              <div>
                <label className="mb-2.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Research Mode
                </label>
                <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Research mode">
                  {MODE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setMode(opt.id);
                          setStages(initialStagesForMode(opt.id));
                        }}
                        className={`flex items-start gap-3 rounded-md border p-3.5 text-left transition-all ${
                          active
                            ? 'border-tealaccent-500/70 bg-tealaccent-500/10 ring-1 ring-tealaccent-500/25'
                            : 'border-slate-700/50 bg-obsidian-950/60 hover:border-slate-600'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-tealaccent-300' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div className="text-sm font-semibold text-slate-100">
                            {opt.label}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {opt.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Query textarea */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="research-question"
                    className="font-mono text-[11px] uppercase tracking-wider text-slate-400"
                  >
                    Research Question
                  </label>
                  <span className="font-mono text-[11px] text-slate-500">
                    {question.length} / 1200
                  </span>
                </div>
                <textarea
                  id="research-question"
                  rows={4}
                  maxLength={1200}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      executeResearch();
                    }
                  }}
                  placeholder="Example: Compare the cost, lifecycle emissions, and grid-scale readiness of LFP vs sodium-ion battery storage."
                  className="w-full resize-y rounded-md border border-slate-700/60 bg-obsidian-950/90 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-tealaccent-500 focus:outline-none focus:ring-1 focus:ring-tealaccent-500/40"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-4">
                <div className="flex items-center gap-4">
                  {history.length > 0 && (
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={useContext}
                        onChange={(e) => setUseContext(e.target.checked)}
                        className="rounded border-slate-600 bg-obsidian-950 text-tealaccent-500 focus:ring-tealaccent-500/40"
                      />
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                      Include previous context
                    </label>
                  )}
                  <span className="hidden text-[11px] text-slate-500 sm:inline">
                    Ctrl/Cmd + Enter to run
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!question.trim()}
                  className="rm-btn-primary px-6 py-2.5"
                >
                  Run {MODE_OPTIONS.find((m) => m.id === mode)?.label}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Example starter prompts */}
            <div className="mt-7">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate-500">
                Example research questions
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setQuestion(prompt)}
                    className="rm-surface p-3.5 text-left text-xs leading-relaxed text-slate-300 transition-colors hover:border-tealaccent-500/45 hover:text-slate-100"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
