"""
Phase 4: "Persist run state in Redis."

One key per run, holding the full RunState as JSON. Simple on purpose —
the whole point of Phase 4 is durability, not a clever schema. A crashed
process reads this key back and resumes via route_start() in graph.py.
"""
from __future__ import annotations

import redis

from .config import REDIS_URL
from .schemas import RunState

RUN_TTL_SECONDS = 7 * 24 * 60 * 60  # keep finished runs around for a week


class RedisStateStore:
    def __init__(self, redis_url: str = REDIS_URL, client: "redis.Redis | None" = None):
        # Accepting an injected client (e.g. fakeredis in tests) is what
        # makes this testable without a real Redis server.
        self.r = client or redis.from_url(redis_url, decode_responses=True)

    @staticmethod
    def _key(run_id: str) -> str:
        return f"research_run:{run_id}"

    def save(self, state: RunState) -> None:
        """Called after every node. Cheap — one JSON blob write."""
        self.r.set(self._key(state.run_id), state.model_dump_json(), ex=RUN_TTL_SECONDS)

    def load(self, run_id: str) -> RunState | None:
        raw = self.r.get(self._key(run_id))
        if raw is None:
            return None
        return RunState.model_validate_json(raw)

    def exists(self, run_id: str) -> bool:
        return bool(self.r.exists(self._key(run_id)))

    def delete(self, run_id: str) -> None:
        self.r.delete(self._key(run_id))