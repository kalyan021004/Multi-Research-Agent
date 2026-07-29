"""
Phase 4: drive the compiled graph one node at a time, saving state to
Redis after every step. This is what "write graph state after every
node" actually looks like in code — LangGraph's .stream(..., stream_mode
="values") yields the full state after each node runs, and we persist
each one before continuing.
"""
from __future__ import annotations

from .graph import build_graph
from .schemas import RunState, new_id
from .state_store import RedisStateStore

_compiled_graph = build_graph()


def create_run(question: str, store: RedisStateStore) -> str:
    """Fast path only — no LLM calls. This is what the API layer calls
    synchronously before responding, so POST /research can return a
    run_id immediately instead of blocking for the full research run."""
    run_id = new_id("run")
    state = RunState(run_id=run_id, question=question)
    store.save(state)
    return run_id


def start_run(question: str, store: RedisStateStore) -> str:
    """Convenience wrapper for scripts/tests that want to run synchronously
    end-to-end. The API layer does NOT use this — it uses create_run() +
    resume_run() as a background task instead."""
    run_id = create_run(question, store)
    run_to_completion(run_id, store)
    return run_id


def resume_run(run_id: str, store: RedisStateStore) -> None:
    """Load whatever was last persisted and continue. If the run had
    already finished, this is a fast no-op (route_start sends it straight
    to END). If it crashed mid-research, this picks up at the first
    unresolved sub-question instead of re-planning from scratch."""
    state = store.load(run_id)
    if state is None:
        raise ValueError(f"no persisted state for run_id={run_id}")
    run_to_completion(run_id, store, initial_state=state)


def run_to_completion(run_id: str, store: RedisStateStore,
                        initial_state: RunState | None = None) -> RunState:
    state = initial_state or store.load(run_id)
    if state is None:
        raise ValueError(f"no state to run for run_id={run_id}")

    for step_output in _compiled_graph.stream(state, {"recursion_limit": 60},
                                                stream_mode="values"):
        # stream_mode="values" yields the accumulated state dict after
        # each node. Wrap it back into RunState and checkpoint it.
        current = RunState.model_validate(step_output)
        store.save(current)

    return store.load(run_id)