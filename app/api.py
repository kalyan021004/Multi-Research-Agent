"""
Phase 5: "Ship a report endpoint with citations and a trace."

    POST /research              -> {run_id}                 (returns immediately)
    GET  /research/{run_id}     -> status + report if done
    GET  /research/{run_id}/trace  -> full step-by-step log
    GET  /research/{run_id}/stream -> Server-Sent Events, live progress

Notice the background task calls resume_run(), not a dedicated "execute"
function — Phase 4's crash-recovery path and Phase 5's "start a new run"
path are the same code. A brand-new run just happens to have plan=None,
which route_start() already treats as "start from planner."
"""
from __future__ import annotations

import asyncio
import json
import time

from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from . import run_manager
from .schemas import RunStatus
from .state_store import RedisStateStore
import threading

MAX_CONCURRENT_RUNS = 2  # tuned for a 512MB instance — raise this if you upgrade the plan
_active_runs = 0
_active_runs_lock = threading.Lock()

app = FastAPI(title="Multi-Agent Research Assistant")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite frontend
        "https://your-frontend-domain.vercel.app",  # Replace after deployment
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# One shared store for the process. In tests this gets swapped via
# dependency override / monkeypatch — see test_api.py.
_store = RedisStateStore()


def get_store() -> RedisStateStore:
    return _store


class ResearchRequest(BaseModel):
    question: str


class ResearchAccepted(BaseModel):
    run_id: str


@app.post("/research", response_model=ResearchAccepted, status_code=202)
def create_research(payload: ResearchRequest, background_tasks: BackgroundTasks):
    global _active_runs
    with _active_runs_lock:
        if _active_runs >= MAX_CONCURRENT_RUNS:
            raise HTTPException(
                status_code=503,
                detail=f"At capacity ({MAX_CONCURRENT_RUNS} concurrent runs). Try again shortly.",
            )
        _active_runs += 1

    store = get_store()
    run_id = run_manager.create_run(payload.question, store)
    background_tasks.add_task(_run_and_release, run_id, store)
    return ResearchAccepted(run_id=run_id)


def _run_and_release(run_id: str, store: RedisStateStore):
    global _active_runs
    try:
        run_manager.resume_run(run_id, store)
    finally:
        with _active_runs_lock:
            _active_runs -= 1


@app.get("/")
def hello():
    return{
        "Welcome to My Research Agent"
    }

@app.get("/research/{run_id}")
def get_research(run_id: str):
    store = get_store()
    state = store.load(run_id)
    if state is None:
        raise HTTPException(status_code=404, detail="run_id not found")

    sub_question_progress = None
    if state.plan is not None:
        sub_question_progress = [
            {"question": sq.question, "status": sq.status.value, "revisions": sq.revision_count}
            for sq in state.plan.sub_questions
        ]

    return {
        "run_id": state.run_id,
        "status": state.status.value,
        "question": state.question,
        "sub_questions": sub_question_progress,
        "findings_count": len(state.findings),
        "tokens_used": state.tokens_used,
        "elapsed_seconds": round(time.time() - state.started_at, 1),
        "report": state.report.model_dump() if state.report else None,
        "error": state.error,
    }


@app.get("/research/{run_id}/trace")
def get_trace(run_id: str):
    store = get_store()
    state = store.load(run_id)
    if state is None:
        raise HTTPException(status_code=404, detail="run_id not found")

    return {
        "run_id": state.run_id,
        "status": state.status.value,
        "tokens_used": state.tokens_used,
        "steps": [s.model_dump() for s in state.step_log],
    }


@app.get("/research/{run_id}/stream")
async def stream_research(run_id: str):
    """SSE endpoint — polls the same Redis key the graph writes to and
    pushes any new step-log entries as they land, plus a final event when
    the run finishes. This is what turns 'wait 5 minutes for one response'
    into a UI that shows progress."""
    store = get_store()

    async def event_generator():
        last_step_count = 0
        while True:
            state = store.load(run_id)
            if state is None:
                yield _sse({"error": "run_id not found"})
                return

            if len(state.step_log) > last_step_count:
                for step in state.step_log[last_step_count:]:
                    yield _sse({"type": "step", "step": step.model_dump()})
                last_step_count = len(state.step_log)

            if state.status in (RunStatus.done, RunStatus.failed):
                yield _sse({
                    "type": "final",
                    "status": state.status.value,
                    "report": state.report.model_dump() if state.report else None,
                    "error": state.error,
                })
                return

            await asyncio.sleep(0.5)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"