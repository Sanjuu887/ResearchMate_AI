"""Mocked reliability tests for Gemini retry, fallback, deadlines, and SSE error termination."""

from __future__ import annotations

import json
import time
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

from fastapi.testclient import TestClient

from backend.api.main import app
from backend.config import AppConfig
from backend.research import researchmate


class FakeAPIError(Exception):
    def __init__(self, code: int, status: str = "", message: str = "", headers: dict | None = None):
        super().__init__(message)
        self.code = code
        self.status = status
        self.message = message
        self.headers = headers or {}


def _make_sdk(side_effect):
    client = Mock()
    async_client = Mock()
    async_client.__aenter__ = AsyncMock(return_value=async_client)
    async_client.__aexit__ = AsyncMock(return_value=None)
    async_client.models = Mock()
    async_client.models.generate_content = AsyncMock(side_effect=side_effect)
    client.aio = async_client
    genai = Mock(Client=Mock(return_value=client))
    types = Mock(
        GenerateContentConfig=lambda **kwargs: SimpleNamespace(**kwargs),
        HttpOptions=lambda **kwargs: SimpleNamespace(**kwargs),
    )
    return (genai, types, FakeAPIError), async_client


class GeminiReliabilityTests(unittest.IsolatedAsyncioTestCase):
    def _cfg(self, fallback: str = "fallback-flash", max_retries: int = 2, timeout_s: int = 25):
        return AppConfig(
            gemini_api_key="test-secret-key",
            gemini_model="primary-flash",
            gemini_fallback_model=fallback,
            gemini_max_retries=max_retries,
            gemini_request_timeout_seconds=timeout_s,
        )

    def _messages(self):
        return [
            {"role": "system", "content": "Be concise."},
            {"role": "user", "content": "Summarize."},
        ]

    async def test_primary_model_success_on_first_attempt(self):
        sdk, async_client = _make_sdk([Mock(text="Primary OK")])
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ):
            out = await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(out, "Primary OK")
        self.assertEqual(async_client.models.generate_content.await_count, 1)
        self.assertEqual(
            async_client.models.generate_content.await_args.kwargs["model"],
            "primary-flash",
        )

    async def test_primary_unavailable_retries_with_backoff_then_succeeds(self):
        sdk, async_client = _make_sdk(
            [
                FakeAPIError(503, "UNAVAILABLE", "high demand"),
                FakeAPIError(503, "UNAVAILABLE", "still overloaded"),
                Mock(text="Recovered on retry 2"),
            ]
        )
        sleep_mock = AsyncMock()
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ), patch.object(researchmate.asyncio, "sleep", new=sleep_mock):
            out = await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(out, "Recovered on retry 2")
        self.assertEqual(async_client.models.generate_content.await_count, 3)
        self.assertEqual(sleep_mock.await_count, 2)
        self.assertTrue(sleep_mock.await_args_list[1].args[0] >= sleep_mock.await_args_list[0].args[0] * 0.8)

    async def test_primary_deadline_exceeded_falls_back_and_succeeds(self):
        sdk, async_client = _make_sdk(
            [
                FakeAPIError(504, "DEADLINE_EXCEEDED", "expired"),
                FakeAPIError(504, "DEADLINE_EXCEEDED", "expired"),
                FakeAPIError(504, "DEADLINE_EXCEEDED", "expired"),
                Mock(text="Fallback answer"),
            ]
        )
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ), patch.object(researchmate.asyncio, "sleep", new=AsyncMock()):
            out = await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(out, "Fallback answer")
        models_called = [
            call.kwargs["model"]
            for call in async_client.models.generate_content.await_args_list
        ]
        self.assertEqual(
            models_called,
            ["primary-flash", "primary-flash", "primary-flash", "fallback-flash"],
        )

    async def test_http_429_respects_retry_after_and_retries(self):
        sdk, async_client = _make_sdk(
            [
                FakeAPIError(429, "RESOURCE_EXHAUSTED", "rate limit", headers={"Retry-After": "1.5"}),
                Mock(text="OK after rate limit"),
            ]
        )
        sleep_mock = AsyncMock()
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ), patch.object(researchmate.asyncio, "sleep", new=sleep_mock):
            out = await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(out, "OK after rate limit")
        sleep_mock.assert_awaited_once_with(1.5)

    async def test_auth_error_does_not_retry_or_fallback(self):
        for code, status in ((401, "UNAUTHENTICATED"), (403, "PERMISSION_DENIED")):
            sdk, async_client = _make_sdk([FakeAPIError(code, status, "bad key test-secret-key")])
            with self.subTest(code=code), patch.object(
                researchmate, "get_config", return_value=self._cfg()
            ), patch.object(researchmate, "_load_gemini_sdk", return_value=sdk), patch.object(
                researchmate.asyncio, "sleep", new=AsyncMock()
            ) as sleep_mock:
                with self.assertRaisesRegex(researchmate.ResearchError, "API key or its permissions") as err:
                    await researchmate._generate_with_gemini(self._messages())
            self.assertEqual(async_client.models.generate_content.await_count, 1)
            sleep_mock.assert_not_awaited()
            self.assertNotIn("test-secret-key", str(err.exception))

    async def test_both_primary_and_fallback_failing_reports_both_models(self):
        sdk, async_client = _make_sdk(
            [
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
                FakeAPIError(503, "UNAVAILABLE", "overloaded"),
            ]
        )
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ), patch.object(researchmate.asyncio, "sleep", new=AsyncMock()):
            with self.assertRaisesRegex(
                researchmate.ResearchError,
                r"Both primary model 'primary-flash' and fallback model 'fallback-flash' failed",
            ):
                await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(async_client.models.generate_content.await_count, 6)

    async def test_overall_deadline_expiration_prevents_retries(self):
        sdk, async_client = _make_sdk(
            [FakeAPIError(503, "UNAVAILABLE", "overloaded")]
        )
        expired_deadline = time.monotonic() - 1.0
        with patch.object(researchmate, "get_config", return_value=self._cfg()), patch.object(
            researchmate, "_load_gemini_sdk", return_value=sdk
        ), patch.object(researchmate.asyncio, "sleep", new=AsyncMock()) as sleep_mock:
            with researchmate.use_deadline(expired_deadline):
                with self.assertRaisesRegex(researchmate.ResearchError, "DEADLINE_EXCEEDED / timeout"):
                    await researchmate._generate_with_gemini(self._messages())
        self.assertEqual(async_client.models.generate_content.await_count, 0)
        sleep_mock.assert_not_awaited()

    def test_sse_stream_terminates_cleanly_with_error_and_partial_sources(self):
        client = TestClient(app)
        cfg = AppConfig(
            gemini_api_key="test-secret-key",
            tavily_api_key="test-tavily-key",
            gemini_model="primary-flash",
            gemini_fallback_model="fallback-flash",
        )
        plan_resp = {"needs_research": True, "queries": ["heat pump cost"]}
        search_resp = {
            "results": [
                {
                    "title": "Heat Pump Study",
                    "url": "https://energy.example/hp",
                    "snippet": "Measured heat pump costs across regions.",
                    "score": 0.9,
                }
            ]
        }

        with patch("backend.api.main.load_config", return_value=cfg), patch(
            "backend.research.engine.researchmate.plan_question",
            new=AsyncMock(return_value=plan_resp),
        ), patch(
            "backend.research.engine.server.search_web",
            new=AsyncMock(return_value=search_resp),
        ), patch(
            "backend.research.engine._generate_with_gemini",
            new=AsyncMock(
                side_effect=researchmate.ResearchError(
                    "Gemini is temporarily unavailable (HTTP 503). Both primary model 'primary-flash' and fallback model 'fallback-flash' failed."
                )
            ),
        ):
            res = client.post(
                "/api/research/stream",
                json={"question": "What do heat pumps cost?", "mode": "quick"},
            )

        self.assertEqual(res.status_code, 200)
        frames = [
            json.loads(block.strip()[6:])
            for block in res.text.split("\n\n")
            if block.strip().startswith("data: ")
        ]
        self.assertEqual(frames[-1]["type"], "error")
        self.assertIn("temporarily unavailable", frames[-1]["message"])
        self.assertEqual(len(frames[-1]["partial_sources"]), 1)
        self.assertEqual(frames[-1]["partial_sources"][0]["id"], "S1")


if __name__ == "__main__":
    unittest.main()
