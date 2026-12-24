"""Lightweight bounded in-memory TTL cache for search results."""

from __future__ import annotations

import threading
import time
from typing import Any


class TTLCache:
    """Thread-safe bounded TTL cache with oldest-entry eviction."""

    def __init__(self, max_size: int = 128, ttl_seconds: int = 600) -> None:
        self._max_size = max(1, max_size)
        self._ttl_seconds = max(1, ttl_seconds)
        self._data: dict[str, tuple[float, Any]] = {}
        self._lock = threading.Lock()

    def get(self, key: str) -> Any | None:
        now = time.monotonic()
        with self._lock:
            entry = self._data.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                self._data.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any) -> None:
        now = time.monotonic()
        with self._lock:
            # Prune expired entries first
            expired = [k for k, (exp, _) in self._data.items() if now >= exp]
            for k in expired:
                self._data.pop(k, None)
            if key not in self._data and len(self._data) >= self._max_size:
                oldest_key = min(self._data, key=lambda k: self._data[k][0])
                self._data.pop(oldest_key, None)
            self._data[key] = (now + self._ttl_seconds, value)

    def clear(self) -> None:
        with self._lock:
            self._data.clear()


search_cache = TTLCache(max_size=128, ttl_seconds=600)
