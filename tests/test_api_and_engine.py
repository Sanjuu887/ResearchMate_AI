"""Targeted offline tests for the new FastAPI API, Research Engine, Source Intelligence, and Exports."""

from __future__ import annotations

import json
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from backend.api.main import app
from backend.research.cache import search_cache
from backend.research.engine import run_research_report
from backend.research.intelligence import (
    deduplicate_with_stats,
    detect_conflict_cues,
    evaluate_evidence,
    parse_report_sections,
)
from backend.schemas import ResearchReport, SourceItem
from backend.config import AppConfig


class SourceIntelligenceTests(unittest.TestCase):
    def test_deduplicate_with_stats_removes_url_and_near_duplicates(self):
        results = [
            {
                "title": "Sodium ion battery grid storage study 2026",
                "url": "https://example.com/sodium/?utm_source=x",
                "snippet": "Sodium ion battery grid storage study reports lower raw material costs.",
                "score": 0.9,
            },
            {
                "title": "Sodium ion battery grid storage study duplicate",
                "url": "https://EXAMPLE.com/sodium/#top",
                "snippet": "Duplicate URL result.",
                "score": 0.5,
            },
            {
                "title": "Sodium ion battery grid storage study 2026",
                "url": "https://mirror.example/sodium-copy",
                "snippet": "Sodium ion battery grid storage study reports lower raw material costs.",
                "score": 0.6,
            },
            {
                "title": "Tomato gardening tips",
                "url": "https://garden.example/tips",
                "snippet": "Water tomatoes every morning in summer.",
                "score": 0.1,
            },
        ]
        kept, dup_urls, near_dups = deduplicate_with_stats(
            results, "sodium ion battery grid storage", ["sodium ion battery"]
        )
        self.assertEqual(len(kept), 1)
        self.assertEqual(dup_urls, 1)
        self.assertEqual(near_dups, 1)

    def test_conflict_cues_detect_divergent_percentages(self):
        sources = [
            SourceItem(
                id="S1",
                title="Report A",
                url="https://a.example/report",
                content="Battery grid storage efficiency reached 92% in recent field trials.",
                retrieved_as="page",
            ),
            SourceItem(
                id="S2",
                title="Report B",
                url="https://b.example/report",
                content="Battery grid storage efficiency reached 78% in recent field trials.",
                retrieved_as="page",
            ),
        ]
        cues = detect_conflict_cues(sources)
        self.assertEqual(len(cues), 1)
        self.assertIn("92", cues[0].note)
        self.assertIn("78", cues[0].note)

    def test_parse_report_sections_splits_structured_headings(self):
        md = (
            "## Executive Summary\nSolid-state batteries remain early.\n\n"
            "## Key Findings\n- Energy density is higher [S1].\n- Manufacturing costs remain elevated [S2].\n\n"
            "## Detailed Analysis\nMultiple automakers target small-scale production.\n\n"
            "## Research Gaps and Limitations\nLong-term cycle data is scarce.\n\n"
            "## Conclusion\nCommercialization is gradual."
        )
        sections = parse_report_sections(md)
        self.assertIn("early", sections.executive_summary)
        self.assertEqual(len(sections.key_findings), 2)
        self.assertIn("automakers", sections.detailed_analysis)
        self.assertIn("scarce", sections.gaps_and_limitations)
        self.assertIn("gradual", sections.conclusion)


class ResearchEngineModesTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        search_cache.clear()
        self.cfg = AppConfig(
            gemini_api_key="test-gemini-secret",
            tavily_api_key="test-tavily-secret",
            max_deep_rounds=2,
            research_timeout_seconds=60,
        )

    async def test_quick_answer_skips_page_fetching_and_cites_snippet(self):
        with patch(
            "backend.research.engine.researchmate.plan_question",
            new=AsyncMock(side_effect=AssertionError("Quick Answer must skip planning LLM call")),
        ), patch(
            "backend.research.engine.server.search_web",
            new=AsyncMock(
                return_value={
                    "results": [
                        {
                            "title": "LFP Battery Cost Overview",
                            "url": "https://energy.example/lfp",
                            "snippet": "LFP battery pack costs fell significantly in grid projects.",
                            "score": 0.92,
                        }
                    ]
                }
            ),
        ), patch(
            "backend.research.engine.server.fetch_and_chunk",
            new=AsyncMock(side_effect=AssertionError("Quick Answer must not crawl full pages")),
        ), patch(
            "backend.research.engine._generate_with_gemini",
            new=AsyncMock(return_value="## Executive Summary\nLFP pack costs fell substantially [S1]."),
        ):
            report = await run_research_report("What happened to LFP battery costs?", "quick", config=self.cfg)

        self.assertEqual(report.mode, "quick")
        self.assertTrue(report.searched)
        self.assertEqual(report.rounds_executed, 1)
        self.assertEqual(len(report.sources), 1)
        self.assertEqual(report.sources[0].retrieved_as, "search snippet")
        self.assertTrue(report.sources[0].cited)

    async def test_deep_research_runs_gap_detection_and_respects_round_limit(self):
        plan_json = json.dumps(
            {
                "needs_research": True,
                "title": "Solid-State Battery Commercialization",
                "objective": "Assess technical and manufacturing readiness.",
                "dimensions": ["electrolyte", "cost", "safety"],
                "sub_questions": [
                    "What are solid electrolyte bottlenecks?",
                    "What manufacturing scale-up timelines are reported?",
                ],
                "queries": ["solid state battery electrolyte bottlenecks"],
            }
        )
        followup_round1_json = json.dumps({"queries": ["solid state battery manufacturing timeline 2026"]})
        followup_round2_json = json.dumps({"queries": []})
        report_md = (
            "## Executive Summary\nProgress is steady but uneven [S1].\n\n"
            "## Key Findings\n- Electrolyte stability remains a challenge [S1].\n"
            "- Pilot manufacturing timelines vary across vendors [S2].\n\n"
            "## Research Gaps and Limitations\nFew independent long-term field trials exist.\n\n"
            "## Conclusion\nGradual rollout expected."
        )

        # Round 1 returns only 1 source covering part of SQ1; Round 2 returns a second source for SQ2
        search_side_effect = [
            {
                "results": [
                    {
                        "title": "Solid Electrolyte Review",
                        "url": "https://lab.example/electrolyte",
                        "snippet": "Solid electrolyte bottlenecks affect battery stability.",
                        "score": 0.9,
                    }
                ]
            },
            {
                "results": [
                    {
                        "title": "Manufacturing Scale-Up Report",
                        "url": "https://ind.example/manufacturing",
                        "snippet": "Manufacturing scale-up timelines for solid state batteries span years.",
                        "score": 0.88,
                    }
                ]
            },
        ]

        fetch_side_effect = [
            {
                "chunks": [
                    {
                        "id": "c1",
                        "url": "https://lab.example/electrolyte",
                        "title": "Solid Electrolyte Review",
                        "text": "Solid electrolyte bottlenecks include dendrite growth and interface resistance in cells. " * 4,
                    }
                ],
                "fetched_urls": 1,
                "failed_pages": [],
            },
            {
                "chunks": [
                    {
                        "id": "c2",
                        "url": "https://ind.example/manufacturing",
                        "title": "Manufacturing Scale-Up Report",
                        "text": "Pilot manufacturing scale-up timelines vary widely across automotive battery lines. " * 4,
                    }
                ],
                "fetched_urls": 1,
                "failed_pages": [],
            },
        ]

        with patch(
            "backend.research.engine._generate_with_gemini",
            new=AsyncMock(side_effect=[plan_json, followup_round1_json, followup_round2_json, report_md]),
        ), patch(
            "backend.research.engine.server.search_web",
            new=AsyncMock(side_effect=search_side_effect),
        ) as mock_search, patch(
            "backend.research.engine.server.fetch_and_chunk",
            new=AsyncMock(side_effect=fetch_side_effect),
        ):
            report = await run_research_report(
                "Analyze solid-state battery commercialization", "deep", config=self.cfg
            )

        self.assertEqual(report.mode, "deep")
        self.assertEqual(report.rounds_executed, 2)
        self.assertLessEqual(report.rounds_executed, 1 + self.cfg.max_deep_rounds)
        self.assertEqual(mock_search.await_count, 2)
        self.assertEqual(len(report.sources), 2)
        self.assertTrue(all(s.cited for s in report.sources))
        self.assertGreaterEqual(len(report.topic_breakdown), 1)
        self.assertTrue(report.sections.key_findings)


class FastAPIEndpointsTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health_endpoint_does_not_expose_secrets(self):
        cfg = AppConfig(
            gemini_api_key="super-secret-gemini",
            tavily_api_key="super-secret-tavily",
            gemini_model="gemini-3.8-flash",
        )
        with patch("backend.api.main.load_config", return_value=cfg):
            res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.text
        self.assertNotIn("super-secret-gemini", body)
        self.assertNotIn("super-secret-tavily", body)
        data = res.json()
        self.assertTrue(data["gemini_configured"])
        self.assertTrue(data["tavily_configured"])
        self.assertIn("deep", data["modes"])

    def test_export_endpoints_return_pdf_markdown_and_json(self):
        report = ResearchReport(
            run_id="testrun123",
            title="Heat Pump Efficiency",
            question="How efficient are heat pumps in cold climates?",
            mode="standard",
            depth="Standard Research",
            generated_at="2026-12-25T00:00:00+00:00",
            elapsed_ms=2400,
            rounds_executed=1,
            answer_markdown="## Executive Summary\nField data shows solid cold-climate efficiency [S1].",
            sources=[
                SourceItem(
                    id="S1",
                    title="Cold Climate Heat Pump Field Study",
                    url="https://energy.example/heat-pumps",
                    domain="energy.example",
                    content="Measured COP remained above 2.0 at sub-zero temperatures.",
                    retrieved_as="page",
                    cited=True,
                )
            ],
        )

        payload = {"report": report.model_dump()}

        pdf_res = self.client.post("/api/export/pdf", json=payload)
        self.assertEqual(pdf_res.status_code, 200)
        self.assertTrue(pdf_res.content.startswith(b"%PDF-"))

        md_res = self.client.post("/api/export/markdown", json=payload)
        self.assertEqual(md_res.status_code, 200)
        self.assertIn("https://energy.example/heat-pumps", md_res.text)

        json_res = self.client.post("/api/export/json", json=payload)
        self.assertEqual(json_res.status_code, 200)
        parsed = json_res.json()
        self.assertEqual(parsed["mode"], "standard")
        self.assertEqual(parsed["citations_map"], {"S1": "https://energy.example/heat-pumps"})

    def test_unknown_run_id_returns_404_and_invalid_export_returns_400(self):
        self.assertEqual(self.client.get("/api/research/does-not-exist").status_code, 404)
        self.assertEqual(self.client.post("/api/export/pdf", json={}).status_code, 400)


if __name__ == "__main__":
    unittest.main()
