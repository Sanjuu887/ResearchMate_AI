"""Pydantic schemas for the ResearchMate AI REST & SSE API."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

ResearchMode = Literal["quick", "standard", "deep"]

MODE_LABELS: dict[ResearchMode, str] = {
    "quick": "Quick Answer",
    "standard": "Standard Research",
    "deep": "Deep Research",
}


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2500)


class ResearchRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1200)
    mode: ResearchMode = "standard"
    conversation_history: list[ConversationTurn] = Field(default_factory=list, max_length=8)


class SourceItem(BaseModel):
    id: str
    title: str
    url: str
    domain: str = ""
    publisher: str = ""
    published_date: str = ""
    content: str = ""
    snippet: str = ""
    retrieved_as: Literal["page", "search snippet"] = "search snippet"
    relevance_score: float = 0.0
    cited: bool = False


class SubQuestionCoverage(BaseModel):
    sub_question: str
    status: Literal["covered", "partial", "missing"]
    matched_source_ids: list[str] = Field(default_factory=list)
    page_source_count: int = 0
    snippet_only_count: int = 0
    term_coverage_ratio: float = 0.0


class ConflictCue(BaseModel):
    topic_terms: list[str] = Field(default_factory=list)
    source_a_id: str
    source_a_excerpt: str
    source_b_id: str
    source_b_excerpt: str
    note: str


class TopicCluster(BaseModel):
    cluster_id: int
    label: str
    keywords: list[str] = Field(default_factory=list)
    chunk_count: int = 0
    summary: str = ""
    source_urls: list[str] = Field(default_factory=list)


class ResearchPlan(BaseModel):
    needs_research: bool
    objective: str = ""
    dimensions: list[str] = Field(default_factory=list)
    sub_questions: list[str] = Field(default_factory=list)
    queries: list[str] = Field(default_factory=list)


class EvidenceEvaluation(BaseModel):
    total_retrieved: int = 0
    fetched_page_count: int = 0
    snippet_only_count: int = 0
    cited_source_count: int = 0
    duplicate_urls_removed: int = 0
    near_duplicates_removed: int = 0
    coverage: list[SubQuestionCoverage] = Field(default_factory=list)
    conflicts: list[ConflictCue] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)


class ReportSections(BaseModel):
    executive_summary: str = ""
    key_findings: list[str] = Field(default_factory=list)
    detailed_analysis: str = ""
    supporting_evidence: str = ""
    conflicting_information: str = ""
    gaps_and_limitations: str = ""
    conclusion: str = ""


class ExecutionStageLog(BaseModel):
    stage: str
    label: str
    status: Literal["completed", "skipped", "warning", "failed"] = "completed"
    detail: str = ""
    duration_ms: int = 0


class ResearchReport(BaseModel):
    run_id: str
    title: str
    question: str
    mode: ResearchMode
    depth: str
    status: Literal["completed", "partial"] = "completed"
    searched: bool = True
    generated_at: str
    elapsed_ms: int = 0
    rounds_executed: int = 0
    max_additional_rounds: int = 0
    answer_markdown: str
    sections: ReportSections = Field(default_factory=ReportSections)
    plan: ResearchPlan | None = None
    sources: list[SourceItem] = Field(default_factory=list)
    all_retrieved_count: int = 0
    topic_breakdown: list[TopicCluster] = Field(default_factory=list)
    evidence_evaluation: EvidenceEvaluation = Field(default_factory=EvidenceEvaluation)
    gaps_and_limitations: list[str] = Field(default_factory=list)
    stages: list[ExecutionStageLog] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)


class ExportRequest(BaseModel):
    report: ResearchReport | None = None
    run_id: str | None = None


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "ResearchMate AI API"
    version: str = "2.0.0"
    gemini_configured: bool
    tavily_configured: bool
    gemini_model: str
    tavily_search_depth: str
    mcp_available: bool = True
    modes: dict[str, dict[str, Any]]
