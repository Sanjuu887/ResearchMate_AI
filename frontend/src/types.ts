export type ResearchMode = 'quick' | 'standard' | 'deep';

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface SourceItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  publisher: string;
  published_date: string;
  content: string;
  snippet: string;
  retrieved_as: 'page' | 'search snippet';
  relevance_score: number;
  cited: boolean;
}

export interface SubQuestionCoverage {
  sub_question: string;
  status: 'covered' | 'partial' | 'missing';
  matched_source_ids: string[];
  page_source_count: number;
  snippet_only_count: number;
  term_coverage_ratio: number;
}

export interface ConflictCue {
  topic_terms: string[];
  source_a_id: string;
  source_a_excerpt: string;
  source_b_id: string;
  source_b_excerpt: string;
  note: string;
}

export interface TopicCluster {
  cluster_id: number;
  label: string;
  keywords: string[];
  chunk_count: number;
  summary: string;
  source_urls: string[];
}

export interface ResearchPlan {
  needs_research: boolean;
  objective: string;
  dimensions: string[];
  sub_questions: string[];
  queries: string[];
}

export interface EvidenceEvaluation {
  total_retrieved: number;
  fetched_page_count: number;
  snippet_only_count: number;
  cited_source_count: number;
  duplicate_urls_removed: number;
  near_duplicates_removed: number;
  coverage: SubQuestionCoverage[];
  conflicts: ConflictCue[];
  gaps: string[];
}

export interface ReportSections {
  executive_summary: string;
  key_findings: string[];
  detailed_analysis: string;
  supporting_evidence: string;
  conflicting_information: string;
  gaps_and_limitations: string;
  conclusion: string;
}

export interface ExecutionStageLog {
  stage: string;
  label: string;
  status: 'completed' | 'skipped' | 'warning' | 'failed';
  detail: string;
  duration_ms: number;
}

export interface ResearchReport {
  run_id: string;
  title: string;
  question: string;
  mode: ResearchMode;
  depth: string;
  status: 'completed' | 'partial';
  searched: boolean;
  generated_at: string;
  elapsed_ms: number;
  rounds_executed: number;
  max_additional_rounds: number;
  answer_markdown: string;
  sections: ReportSections;
  plan: ResearchPlan | null;
  sources: SourceItem[];
  all_retrieved_count: number;
  topic_breakdown: TopicCluster[];
  evidence_evaluation: EvidenceEvaluation;
  gaps_and_limitations: string[];
  stages: ExecutionStageLog[];
  notes: string[];
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  gemini_configured: boolean;
  tavily_configured: boolean;
  gemini_model: string;
  tavily_search_depth: string;
  mcp_available: boolean;
  modes: Record<
    ResearchMode,
    {
      label: string;
      max_initial_queries: number;
      max_sources: number;
      fetch_pages: boolean;
      cluster_topics: boolean;
      max_additional_rounds: number;
    }
  >;
}

export interface StreamEvent {
  type: 'stage' | 'plan' | 'search' | 'fetch' | 'evaluation' | 'gap' | 'topics' | 'complete' | 'error';
  run_id?: string;
  elapsed_ms?: number;
  stage?: string;
  status?: 'running' | 'completed' | 'warning' | 'failed';
  label?: string;
  detail?: string;
  round?: number;
  plan?: ResearchPlan;
  raw_result_count?: number;
  selected_source_count?: number;
  duplicate_urls_removed?: number;
  near_duplicates_removed?: number;
  queries_executed?: string[];
  chunks_count?: number;
  fetched_urls?: number;
  evaluation?: EvidenceEvaluation;
  followup_queries?: string[];
  gaps?: string[];
  cluster_count?: number;
  report?: ResearchReport;
  message?: string;
}
