<div align="center">

# ResearchMate AI

**An intelligent, evidence-driven AI research platform that plans research, searches the web, evaluates evidence, detects information gaps, and generates structured reports with source citations.**

[![GitHub](https://img.shields.io/badge/GitHub-Sanjuu887%2FResearchMate__AI-111a26?style=flat-square&logo=github)](https://github.com/Sanjuu887/ResearchMate_AI)
[![Python](https://img.shields.io/badge/Python-3.11+-14b8a6?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-0d9488?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-0f1723?style=flat-square&logo=react&logoColor=2dd4bf)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-c9a25e?style=flat-square)](LICENSE)

</div>

---

## Overview

ResearchMate AI turns open-ended questions into structured, source-grounded research reports. Instead of relying on unverified model recall, the platform decomposes questions into focused queries, retrieves live web evidence, extracts readable page text, checks coverage and potential discrepancies, and links claims back to actual retrieved URLs.

> **Engineering honesty:** ResearchMate AI is a structured research orchestration pipeline with agent-like planning, tool selection, evidence evaluation, and bounded iterative search in Deep Research mode. It is **not** a fully autonomous multi-agent swarm. Always verify critical claims directly against the linked primary sources.

---

## Live Demo

- **Previous Streamlit Deployment:** <https://researchmateeai.streamlit.app/>
  *(Serves the preserved legacy `app.py` Streamlit interface. It does not automatically serve the new React + FastAPI platform.)*
- **New Full-Stack Platform (React + FastAPI):** Ready for single-service deployment via [`Dockerfile`](Dockerfile) or [`render.yaml`](render.yaml). See [Deployment](#deployment) below for exact steps.

---

## GitHub Repository

<https://github.com/Sanjuu887/ResearchMate_AI>

---

## Key Features

- **Three Distinct Research Modes** — Quick Answer, Standard Research, and Deep Research, each backed by its own execution pipeline and budgets.
- **Adaptive Research Planner** — Breaks complex questions into an explicit research objective, dimensions, non-redundant sub-questions, and focused Tavily queries.
- **Bounded Iterative Deep Research** — Detects uncovered sub-questions and discrepancy cues after Round 1 and executes up to **2 additional targeted search rounds** within strict search-count and time limits.
- **Source Intelligence & Provenance** — Normalizes URLs, removes duplicate URLs and near-duplicate snippets, distinguishes **fetched page content** from **search snippets only**, and surfaces heuristic numeric/polarity conflict cues (no fabricated credibility percentages).
- **Real-Time Progress (SSE)** — Streams live backend execution stages over Server-Sent Events with actual counts and durations.
- **Structured Research Report UI** — Sticky table of contents, executive summary, key findings, detailed analysis, TF-IDF/K-Means topic breakdown, sub-question coverage matrix, discrepancy cues, limitations, and expandable source cards linked to inline citations.
- **Multi-Format Exports** — Branded paginated **PDF** (ReportLab, `Page X of Y`), clean **Markdown**, and full structured **JSON**.
- **Preserved FastMCP Server** — Standalone `server.py` exposes all 6 core research tools to compatible MCP clients over Streamable HTTP.
- **Legacy Compatibility** — Existing `app.py` (Streamlit), `research_workflow.py`, and configuration/secrets handling remain intact.

---

## Three Research Modes

| Mode | Purpose | Planning & Search | Extraction & Analysis | Iterative Rounds |
| --- | --- | --- | --- | --- |
| **Quick Answer** | Fast, focused answers | 1 direct Tavily search (no planning LLM call) | Search snippets directly; concise cited answer (1 LLM call) | None |
| **Standard Research** | Balanced investigations | Objective + sub-questions (up to 2 queries) | Async HTTPX page extraction (up to 5 sources) + coverage check | None |
| **Deep Research** | Comprehensive evidence-driven reports | Adaptive planner (objective, dimensions, up to 3 initial queries) | Async page extraction (up to 8 sources), TF-IDF/K-Means topic grouping, gap detection, conflict cues | Up to **+2** gap-driven rounds |

---

## How It Works

The platform includes a dedicated **How It Works** page (`/how-it-works`) explaining the complete execution lifecycle (A–J) directly from the live code:

1. **Query Understanding** — Validates input, answers simple greetings locally, and decides whether web research is needed.
2. **Adaptive Research Planning** — Generates research objectives, dimensions, sub-questions, and targeted queries via Gemini JSON mode.
3. **Web Search** — Queries Tavily Search API with Bearer auth, transient retries, and a bounded in-memory TTL cache.
4. **Content Extraction** — Fetches selected HTTP(S) pages asynchronously via HTTPX (`1.5 MB` cap), strips boilerplate with BeautifulSoup4, and falls back to labeled snippets on failure.
5. **Text Processing** — Chunks extracted text and runs pure-Python TF-IDF + K-Means lexical grouping in Deep Research.
6. **Evidence Evaluation** — Normalizes URLs, filters duplicates and near-duplicates, scores lexical sub-question coverage, and flags heuristic conflict cues.
7. **Iterative Research** — Deep mode runs up to 2 follow-up rounds targeting uncovered or partial sub-questions.
8. **Research Synthesis** — Generates mode-specific structured Markdown grounded in supplied evidence with inline `[S#]` citations.
9. **MCP Integration** — FastMCP exposes the 6 core tools independently for MCP clients.
10. **Report Export** — Exports reports to branded PDF, Markdown, or structured JSON.

---

## Architecture Diagram

```text
┌──────────────────────────────┐
│   React 18 + TypeScript      │
│   Vite · Tailwind · Motion   │
└──────────────┬───────────────┘
               │ REST + SSE (/api/research/stream, /api/export/*)
               ▼
┌──────────────────────────────┐       ┌──────────────────────────────┐
│   FastAPI Backend API        │       │   Standalone FastMCP Server  │
│   backend/api/main.py        │       │   server.py (Streamable HTTP)│
│   - Health & CORS            │       │   - plan_research            │
│   - In-memory ReportStore    │       │   - search_web               │
│   - SPA static serving       │       │   - fetch_and_chunk          │
└──────────────┬───────────────┘       │   - cluster_findings         │
               │ in-process calls      │   - generate_answer          │
               ▼                       │   - generate_report          │
┌──────────────────────────────┐       └──────────────┬───────────────┘
│   Research Engine            │                      │
│   backend/research/          │                      │
│   - engine.py (3 modes)      ├──────────────────────┘
│   - intelligence.py (gaps)   │
│   - cache.py (TTL cache)     │
└──────────────┬───────────────┘
               │
       ┌───────┼───────────┬──────────────────┐
       ▼       ▼           ▼                  ▼
  Gemini API  Tavily   HTTPX + BS4     ReportLab / Exports
  (planning   Search   (extraction)    backend/exports/service.py
  & synthesis)                         report_exports.py
```

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router, `react-markdown`, `remark-gfm`
- **Backend API:** FastAPI, Pydantic v2, Uvicorn, Server-Sent Events (SSE)
- **AI & Search:** Google Gemini (`google-genai`), Tavily Search API
- **Extraction & NLP:** Async HTTPX, BeautifulSoup4, pure-Python TF-IDF & K-Means
- **Tool Protocol:** FastMCP (6 standalone tools)
- **Exports:** ReportLab (PDF), Markdown, JSON
- **Legacy UI:** Streamlit (`app.py`, preserved for backwards compatibility)

---

## Screenshots

Screenshots are not included yet. Capture and place genuine screenshots in a `screenshots/` directory once the new React + FastAPI deployment is live.

---

## Project Structure

```text
ResearchMate_AI/
├── backend/
│   ├── api/
│   │   └── main.py              # FastAPI endpoints, SSE stream, SPA serving
│   ├── exports/
│   │   └── service.py           # PDF, Markdown, JSON export orchestration
│   ├── research/
│   │   ├── cache.py             # Bounded in-memory TTL search cache
│   │   ├── engine.py            # 3-mode async streaming research engine
│   │   └── intelligence.py      # Deduplication, coverage, conflict cues, section parser
│   ├── services/
│   │   └── store.py             # Bounded in-memory completed report store
│   └── schemas.py               # Pydantic request/response contracts
├── frontend/
│   ├── public/favicon.svg       # Custom brand favicon
│   ├── src/
│   │   ├── components/          # Logo, Layout, LiveExecutionPanel, MarkdownBlock, ReportView
│   │   ├── pages/               # HomePage, ResearchPage, HowItWorksPage, AboutPage
│   │   ├── services/api.ts      # REST + SSE client and export downloads
│   │   ├── styles/index.css     # Design tokens and report typography
│   │   ├── types.ts             # Shared TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── tests/
│   ├── test_api_and_engine.py   # New offline tests for FastAPI, engine, intelligence, exports
│   ├── test_config.py
│   ├── test_end_to_end.py
│   ├── test_list_gemini_models.py
│   ├── test_report_exports.py
│   ├── test_researchmate.py
│   ├── test_ui_smoke.py
│   └── run_feature_checks.py
├── app.py                       # Preserved legacy Streamlit app
├── config.py                    # Centralized env / .env / Streamlit secrets config
├── list_gemini_models.py        # Local Gemini model diagnostic
├── report_exports.py            # Branded ReportLab PDF generator
├── research_workflow.py         # Preserved legacy workflow helper
├── researchmate.py              # Core Gemini planning, synthesis, and citations
├── server.py                    # Preserved FastMCP server (6 tools)
├── Dockerfile                   # Single-service multi-stage production image
├── render.yaml                  # Render blueprint for Docker deployment
├── Procfile                     # Process command for PaaS hosts
├── requirements.txt
├── .env.example
└── LICENSE
```

---

## Installation

### Prerequisites

- Python **3.11+**
- Node.js **20+** and `npm`

### Setup

```powershell
# 1. Create and activate Python virtual environment
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Install backend dependencies
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

# 3. Install frontend dependencies
npm install --prefix frontend

# 4. Configure environment variables
Copy-Item .env.example .env
```

Edit `.env` with your real API keys. Never commit `.env` or secret files.

---

## Environment Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key |
| `GEMINI_MODEL` | No | `gemini-3.8-flash` | Enabled Gemini model ID |
| `GEMINI_FALLBACK_MODEL` | No | `""` | Optional fallback model ID if primary returns HTTP 404 |
| `TAVILY_API_KEY` | Yes | — | Tavily Search API key |
| `TAVILY_SEARCH_DEPTH` | No | `advanced` | Tavily search depth (`basic` or `advanced`) |
| `CORS_ORIGINS` | No | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins |
| `MAX_DEEP_ROUNDS` | No | `2` | Maximum additional rounds in Deep Research (`0–2`) |
| `RESEARCH_TIMEOUT_SECONDS` | No | `120` | Wall-clock deadline for deep research loops (`30–300`) |
| `MCP_HOST` | No | `localhost` | Bind host for standalone FastMCP server |
| `MCP_PORT` | No | `8000` | Bind port for standalone FastMCP server |

All API keys remain strictly on the backend and are never sent to the frontend or included in exported reports.

---

## Local Execution

### Option 1 — Full-Stack Development (Hot Reload)

Terminal 1 (FastAPI backend on `http://127.0.0.1:8000`):

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.api.main:app --reload --port 8000
```

Terminal 2 (React Vite dev server on `http://localhost:5173`, proxies `/api` to port `8000`):

```powershell
npm run dev --prefix frontend
```

### Option 2 — Production Build Served by FastAPI (Single Service)

```powershell
npm run build --prefix frontend
.\.venv\Scripts\python.exe -m uvicorn backend.api.main:app --host 0.0.0.0 --port 8000
```

Open <http://localhost:8000>.

### Option 3 — Preserved Legacy Streamlit UI

```powershell
.\.venv\Scripts\python.exe -m streamlit run app.py
```

---

## MCP Setup and Usage

`server.py` exposes the six preserved FastMCP tools over Streamable HTTP for compatible MCP clients:

```powershell
.\.venv\Scripts\python.exe server.py
```

Exposed tools:
- `plan_research`
- `search_web`
- `fetch_and_chunk`
- `cluster_findings`
- `generate_answer`
- `generate_report`

Do not expose the MCP server publicly without authentication and appropriate network controls.

---

## Deployment

### Single-Service Deployment (Recommended — Render / Docker / Railway)

The included [`Dockerfile`](Dockerfile) builds the React frontend (`frontend/dist`) and serves both the static SPA and FastAPI API from one container.

1. Push the repository to GitHub (`Sanjuu887/ResearchMate_AI`).
2. Create a new **Web Service** on [Render](https://render.com/) (or Railway / Fly.io) connected to the repository.
3. Choose **Docker** runtime (automatically detected by [`render.yaml`](render.yaml)).
4. Configure environment secrets in the host dashboard:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (confirm availability with `python list_gemini_models.py`)
   - `TAVILY_API_KEY`
   - `TAVILY_SEARCH_DEPTH=advanced`
   - `CORS_ORIGINS=https://your-deployed-domain` *(in `render.yaml`, this defaults to `*` with credentials disabled for out-of-the-box single-service deploys; restrict it to your deployed origin in production if exposing the API cross-origin)*
   - `GEMINI_FALLBACK_MODEL` *(optional)*
5. Verify health check at `GET /api/health` after deployment.

---

## Testing

All automated tests run offline with mocked Gemini and Tavily responses (no paid API quota spent):

```powershell
# Full unittest suite (existing + new API/engine/intelligence tests)
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

# Structured offline feature summary
.\.venv\Scripts\python.exe tests\run_feature_checks.py

# Frontend TypeScript check and production build
npm run build --prefix frontend
```

To verify which Gemini model IDs are available to your local key (prints model IDs only, never the key):

```powershell
.\.venv\Scripts\python.exe list_gemini_models.py
```

---

## Known Limitations

- Answer quality depends on external search coverage, webpage accessibility, and the selected Gemini model.
- Websites that block automated HTTPX requests or require JS rendering fall back to search-result snippets (clearly labeled).
- TF-IDF / K-Means topic grouping measures lexical similarity, not semantic understanding.
- Conflict cues and sub-question coverage are transparent lexical heuristics, not automated fact-checking or credibility scores.
- Completed reports are stored in a bounded in-memory cache (no external database required), so run IDs do not persist across server restarts. Client-side exports send the full report payload directly.

---

## Future Improvements

- Optional persistent report history storage (SQLite) for cross-restart recall.
- Configurable domain allow/deny filters in the Research workspace UI.
- Headless extraction fallback for JavaScript-heavy documentation sites.
- Automated Playwright end-to-end visual tests and real screenshot capture pipeline.

---

## License

Licensed under the [MIT License](LICENSE).
