"""ResearchMate AI FastAPI Backend.

Serves:
  - GET  /api/health
  - POST /api/research
  - POST /api/research/stream   (Server-Sent Events)
  - GET  /api/research/{run_id}
  - POST /api/export/{fmt}      (pdf | markdown | json)
  - Built React frontend static assets from frontend/dist (single-service deploy)
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from backend.exports.service import export_json, export_markdown, export_pdf
from backend.research.engine import MODE_CONFIG, run_research_report, stream_research
from backend.schemas import (
    ExportRequest,
    HealthResponse,
    MODE_LABELS,
    ResearchReport,
    ResearchRequest,
)
from backend.services.store import report_store
from backend.config import load_config
from backend.research.researchmate import ResearchError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


def _cors_origins() -> list[str]:
    cfg = load_config()
    raw = cfg.cors_origins.strip()
    if raw == "*":
        return ["*"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(
    title="ResearchMate AI API",
    version="2.0.0",
    description="Evidence-driven AI research platform API with adaptive planning, SSE progress, and multi-format exports.",
)

_origins = _cors_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials="*" not in _origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


def _safe_filename(title: str, ext: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", title.strip()).strip("-").lower()
    if not slug:
        slug = "research-report"
    return f"researchmate-{slug[:60]}.{ext}"


def _sanitize_error_message(message: str) -> str:
    cfg = load_config()
    safe = str(message)
    for secret in (cfg.gemini_api_key, cfg.tavily_api_key):
        if secret:
            safe = safe.replace(secret, "[redacted]")
    return safe


@app.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    cfg = load_config()
    return HealthResponse(
        status="ok",
        gemini_configured=bool(cfg.gemini_api_key),
        tavily_configured=bool(cfg.tavily_api_key),
        gemini_model=cfg.gemini_model,
        tavily_search_depth=cfg.tavily_search_depth,
        mcp_available=True,
        modes={
            mode: {
                "label": MODE_LABELS[mode],
                "max_initial_queries": spec["max_initial_queries"],
                "max_sources": spec["max_sources"],
                "fetch_pages": spec["fetch_pages"],
                "cluster_topics": spec["cluster_topics"],
                "max_additional_rounds": (
                    min(cfg.max_deep_rounds, spec["max_additional_rounds"])
                    if mode == "deep"
                    else 0
                ),
            }
            for mode, spec in MODE_CONFIG.items()
        },
    )


@app.post("/api/research", response_model=ResearchReport)
async def run_research(request: ResearchRequest) -> ResearchReport:
    cfg = load_config()
    history = [turn.model_dump() for turn in request.conversation_history]
    try:
        report = await run_research_report(
            question=request.question,
            mode=request.mode,
            conversation_history=history,
            config=cfg,
        )
        report_store.save(report)
        return report
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ResearchError as exc:
        raise HTTPException(status_code=502, detail=_sanitize_error_message(str(exc))) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=_sanitize_error_message(str(exc))) from exc


@app.post("/api/research/stream")
async def run_research_stream(request: ResearchRequest) -> StreamingResponse:
    cfg = load_config()
    history = [turn.model_dump() for turn in request.conversation_history]

    async def event_generator():
        try:
            async for event in stream_research(
                question=request.question,
                mode=request.mode,
                conversation_history=history,
                config=cfg,
            ):
                if event.get("type") == "complete":
                    try:
                        report = ResearchReport.model_validate(event["report"])
                        report_store.save(report)
                    except Exception:
                        pass
                payload = json.dumps(event, ensure_ascii=False)
                yield f"data: {payload}\n\n"
                if event.get("type") == "error":
                    return
        except (ValueError, ResearchError, RuntimeError, TimeoutError) as exc:
            err_payload = json.dumps(
                {
                    "type": "error",
                    "message": _sanitize_error_message(str(exc)),
                },
                ensure_ascii=False,
            )
            yield f"data: {err_payload}\n\n"
        except Exception as exc:
            err_payload = json.dumps(
                {
                    "type": "error",
                    "message": _sanitize_error_message(
                        f"Unexpected research error: {type(exc).__name__}"
                    ),
                },
                ensure_ascii=False,
            )
            yield f"data: {err_payload}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/research/{run_id}", response_model=ResearchReport)
async def get_research(run_id: str) -> ResearchReport:
    report = report_store.get(run_id)
    if report is None:
        raise HTTPException(
            status_code=404,
            detail="Research report not found or expired from in-memory store.",
        )
    return report


@app.post("/api/export/{fmt}")
async def export_report(
    fmt: Literal["pdf", "markdown", "json"],
    request: ExportRequest,
) -> Response:
    report = request.report
    if report is None and request.run_id:
        report = report_store.get(request.run_id)
    if report is None:
        raise HTTPException(
            status_code=400,
            detail="Provide a valid report payload or active run_id to export.",
        )

    try:
        if fmt == "pdf":
            pdf_bytes = export_pdf(report)
            filename = _safe_filename(report.title, "pdf")
            return Response(
                content=pdf_bytes,
                media_type="application/pdf",
                headers={"Content-Disposition": f'attachment; filename="{filename}"'},
            )
        if fmt == "markdown":
            md_text = export_markdown(report)
            filename = _safe_filename(report.title, "md")
            return Response(
                content=md_text.encode("utf-8"),
                media_type="text/markdown; charset=utf-8",
                headers={"Content-Disposition": f'attachment; filename="{filename}"'},
            )
        json_text = export_json(report)
        filename = _safe_filename(report.title, "json")
        return Response(
            content=json_text.encode("utf-8"),
            media_type="application/json; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=_sanitize_error_message(f"Export failed: {exc}"),
        ) from exc


# Serve built React SPA when present (production single-service deployment)
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (FRONTEND_DIST / full_path).resolve()
        try:
            candidate.relative_to(FRONTEND_DIST.resolve())
        except ValueError:
            raise HTTPException(status_code=404, detail="Not found.")
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
