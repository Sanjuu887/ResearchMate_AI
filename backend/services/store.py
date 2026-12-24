"""Bounded in-memory store for completed research reports (no database required)."""

from __future__ import annotations

import threading
import time
from collections import OrderedDict

from backend.schemas import ResearchReport


class ReportStore:
    """Stores recent completed reports in memory with bounded count and TTL."""

    def __init__(self, max_items: int = 50, ttl_seconds: int = 3600) -> None:
        self._max_items = max(1, max_items)
        self._ttl_seconds = max(60, ttl_seconds)
        self._items: OrderedDict[str, tuple[float, ResearchReport]] = OrderedDict()
        self._lock = threading.Lock()

    def save(self, report: ResearchReport) -> None:
        now = time.monotonic()
        with self._lock:
            self._prune(now)
            self._items[report.run_id] = (now + self._ttl_seconds, report)
            self._items.move_to_end(report.run_id)
            while len(self._items) > self._max_items:
                self._items.popitem(last=False)

    def get(self, run_id: str) -> ResearchReport | None:
        now = time.monotonic()
        with self._lock:
            self._prune(now)
            entry = self._items.get(run_id)
            if entry is None:
                return None
            return entry[1]

    def _prune(self, now: float) -> None:
        expired = [k for k, (exp, _) in self._items.items() if now >= exp]
        for k in expired:
            self._items.pop(k, None)


report_store = ReportStore()
