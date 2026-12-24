import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Circle,
  Square,
  Search,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
  FileText,
  Compass,
  RefreshCw,
} from 'lucide-react';
import type { ResearchMode, ResearchPlan, EvidenceEvaluation } from '../types';

export interface StageState {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'warning';
  detail?: string;
}

interface LiveExecutionPanelProps {
  mode: ResearchMode;
  stages: StageState[];
  plan: ResearchPlan | null;
  currentRound: number;
  maxRounds: number;
  rawResultsCount: number;
  selectedSourceCount: number;
  chunksCount: number;
  followupQueries: string[];
  evaluation: EvidenceEvaluation | null;
  elapsedSeconds: number;
  errorMessage: string | null;
  onCancel: () => void;
  onRetry: () => void;
}

const STAGE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  understand: Compass,
  plan: Compass,
  search: Search,
  fetch: Globe,
  topics: Layers,
  evaluate: ShieldCheck,
  gap: Sparkles,
  synthesize: FileText,
};

export function LiveExecutionPanel({
  mode,
  stages,
  plan,
  currentRound,
  maxRounds,
  rawResultsCount,
  selectedSourceCount,
  chunksCount,
  followupQueries,
  evaluation,
  elapsedSeconds,
  errorMessage,
  onCancel,
  onRetry,
}: LiveExecutionPanelProps) {
  const modeLabel =
    mode === 'quick'
      ? 'Quick Answer'
      : mode === 'standard'
        ? 'Standard Research'
        : 'Deep Research';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rm-surface-elevated p-5 sm:p-7"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/40 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            {errorMessage ? (
              <AlertTriangle className="h-5 w-5 text-rose-400" />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-tealaccent-400" />
            )}
            <h2 className="font-display text-lg font-semibold text-slate-100">
              {errorMessage ? 'Research Interrupted' : `Running ${modeLabel}`}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Status updates reflect live backend execution events.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded border border-slate-700/50 bg-obsidian-950/70 px-2.5 py-1 font-mono text-xs text-slate-300">
            {elapsedSeconds.toFixed(1)}s
          </div>
          {mode === 'deep' && currentRound > 0 && (
            <div className="rounded border border-brass-400/35 bg-brass-400/10 px-2.5 py-1 font-mono text-xs text-brass-300">
              Round {currentRound} / {maxRounds}
            </div>
          )}
          {!errorMessage ? (
            <button
              type="button"
              onClick={onCancel}
              className="rm-btn-secondary py-1.5 px-3 text-xs"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetry}
              className="rm-btn-primary py-1.5 px-3 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-md border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
          {errorMessage}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Stage progression */}
        <ol className="space-y-2.5 lg:col-span-3">
          {stages.map((stage) => {
            const Icon = STAGE_ICONS[stage.id] ?? Circle;
            const isRunning = stage.status === 'running';
            const isDone = stage.status === 'completed';
            const isWarn = stage.status === 'warning';

            return (
              <li
                key={stage.id}
                className={`flex items-start gap-3 rounded-md border px-3.5 py-2.5 transition-colors ${
                  isRunning
                    ? 'border-tealaccent-500/45 bg-tealaccent-500/8'
                    : isDone
                      ? 'border-slate-700/40 bg-obsidian-900/50'
                      : isWarn
                        ? 'border-brass-400/35 bg-brass-400/8'
                        : 'border-slate-800/70 bg-obsidian-950/35 opacity-60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-tealaccent-400" />
                  ) : isRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin text-tealaccent-300" />
                  ) : isWarn ? (
                    <AlertTriangle className="h-4 w-4 text-brass-400" />
                  ) : (
                    <Icon className="h-4 w-4 text-slate-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-100">
                    {stage.label}
                  </div>
                  {stage.detail && (
                    <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                      {stage.detail}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {/* Live telemetry snapshot (real backend data only) */}
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                Search Results
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-slate-100">
                {rawResultsCount}
              </div>
            </div>
            <div className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                Selected Sources
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-tealaccent-300">
                {selectedSourceCount}
              </div>
            </div>
            {mode !== 'quick' && (
              <>
                <div className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Extracted Chunks
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-slate-100">
                    {chunksCount}
                  </div>
                </div>
                <div className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Fetched Pages
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-slate-100">
                    {evaluation ? evaluation.fetched_page_count : 0}
                  </div>
                </div>
              </>
            )}
          </div>

          {plan && plan.sub_questions.length > 0 && (
            <div className="rounded-md border border-slate-700/40 bg-obsidian-950/60 p-3.5">
              <div className="mb-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Planned Sub-Questions
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {plan.sub_questions.map((sq, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 font-mono text-[10px] text-tealaccent-400">
                      0{idx + 1}
                    </span>
                    <span>{sq}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {followupQueries.length > 0 && (
            <div className="rounded-md border border-brass-400/30 bg-brass-400/8 p-3.5">
              <div className="mb-1.5 text-[11px] font-mono uppercase tracking-wider text-brass-300">
                Follow-up Queries Triggered
              </div>
              <ul className="space-y-1 text-xs text-slate-200">
                {followupQueries.map((q, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    → {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
