"""
Phase 2: "Add a supervisor that routes and reviews."

The graph shape:

    planner --> researcher --> supervisor --(loop)--> researcher
                                    |
                                    +--(all sub-qs resolved OR budget hit)--> writer --> END

Nothing here decides "be efficient" via a prompt. Every stopping condition
is a plain if-statement against config.BUDGETS, checked in route_after_supervisor.
"""
from __future__ import annotations

import time

from langgraph.graph import StateGraph, START, END

from .config import BUDGETS
from .schemas import RunState, RunStatus, SubQuestionStatus
from .search_tool import SearchTool
from . import agents

_search_tool = SearchTool()


# ------------------------------------------------------------------ nodes --

def planner_node(state: RunState) -> dict:
    t0 = time.time()
    plan, tokens = agents.planner_agent(state.run_id, state.question)

    # Budget clamp: guide says "maximum sub questions" is enforced in the
    # graph, not requested politely in the prompt.
    plan.sub_questions = plan.sub_questions[: BUDGETS.max_sub_questions]

    log = state.step_log + [_log_entry(
        state, "planner", state.question,
        f"{len(plan.sub_questions)} sub-questions", tokens, t0,
    )]
    return {
        "plan": plan,
        "status": RunStatus.researching,
        "step_log": log,
        "tokens_used": state.tokens_used + tokens,
    }


def _next_sub_question(state: RunState):
    """Pick the next sub-question to work: prefer one flagged for revision,
    otherwise the next pending one. Returns None if nothing left to do."""
    for sq in state.plan.sub_questions:
        if sq.status == SubQuestionStatus.revise:
            return sq
    for sq in state.plan.sub_questions:
        if sq.status == SubQuestionStatus.pending:
            return sq
    return None


def researcher_node(state: RunState) -> dict:
    t0 = time.time()
    sq = _next_sub_question(state)
    if sq is None:
        # Nothing to do — shouldn't normally be reached because the router
        # checks this first, but fail safe rather than crash the run.
        return {}

    sq.status = SubQuestionStatus.researching
    new_findings, search_status, tokens = agents.researcher_agent(sq, _search_tool)

    log = state.step_log + [_log_entry(
        state, "researcher", sq.question,
        f"{len(new_findings)} findings, search_status={search_status.value}",
        tokens, t0, tool_calls=["tavily_search", "fetch_and_extract"],
    )]

    # A degraded search is a state the supervisor can act on, not an
    # exception. If search failed outright, mark this sub-question failed
    # rather than looping forever on a dead endpoint.
    if search_status.value != "ok" and not new_findings:
        sq.status = SubQuestionStatus.failed

    return {
        "plan": state.plan,
        "current_sub_question_id": sq.id,
        "findings": state.findings + new_findings,
        "step_log": log,
        "tokens_used": state.tokens_used + tokens,
    }


def supervisor_node(state: RunState) -> dict:
    t0 = time.time()
    sq = next((s for s in state.plan.sub_questions if s.id == state.current_sub_question_id), None)
    if sq is None or sq.status == SubQuestionStatus.failed:
        return {}  # nothing to review — already terminal

    sq_findings = [f for f in state.findings if f.sub_question_id == sq.id]
    decision, tokens = agents.supervisor_review(sq, sq_findings)

    if decision == "revise" and sq.revision_count < BUDGETS.max_revision_passes:
        sq.status = SubQuestionStatus.revise
        sq.revision_count += 1
    else:
        # Either the supervisor is satisfied, or it wanted to revise again
        # but the one-revision cap has already been spent — accept as-is.
        sq.status = SubQuestionStatus.answered

    log = state.step_log + [_log_entry(
        state, "supervisor", sq.question, f"decision={decision}, status={sq.status.value}", tokens, t0,
    )]
    return {"plan": state.plan, "step_log": log, "tokens_used": state.tokens_used + tokens}


def writer_node(state: RunState) -> dict:
    t0 = time.time()
    usable_findings = [
        f for f in state.findings
        if any(sq.id == f.sub_question_id and sq.status == SubQuestionStatus.answered
               for sq in state.plan.sub_questions)
    ]

    report, tokens = agents.writer_agent(state.question, usable_findings)

    # Phase 5 rule pulled forward: reject and regenerate once if a citation
    # doesn't resolve to a real finding, rather than shipping an invented source.
    if not agents.validate_citations(report, usable_findings):
        report, retry_tokens = agents.writer_agent(state.question, usable_findings)
        tokens += retry_tokens

    log = state.step_log + [_log_entry(
        state, "writer", f"{len(usable_findings)} findings",
        f"report with {len(report.citations)} citations", tokens, t0,
    )]
    return {
        "report": report,
        "status": RunStatus.done,
        "step_log": log,
        "tokens_used": state.tokens_used + tokens,
    }


def _log_entry(state, node, input_summary, output_summary, tokens, t0, tool_calls=None):
    from .schemas import StepLogEntry
    return StepLogEntry(
        step=len(state.step_log) + 1,
        node=node,
        input_summary=str(input_summary)[:500],
        output_summary=str(output_summary)[:500],
        tool_calls=tool_calls or [],
        tokens_used=tokens,
        latency_ms=(time.time() - t0) * 1000,
    )


# ------------------------------------------------------------- routing ----

def _budget_exceeded(state: RunState) -> bool:
    wall_clock = time.time() - state.started_at
    return (
        state.tokens_used >= BUDGETS.max_total_tokens
        or wall_clock >= BUDGETS.wall_clock_seconds
    )


def route_after_supervisor(state: RunState) -> str:
    if _budget_exceeded(state):
        return "writer"
    if _next_sub_question(state) is not None:
        return "researcher"
    return "writer"


def route_after_researcher(state: RunState) -> str:
    sq = next((s for s in state.plan.sub_questions if s.id == state.current_sub_question_id), None)
    if sq is not None and sq.status == SubQuestionStatus.failed:
        # Skip review entirely on hard search failures — nothing to supervise.
        return route_after_supervisor(state)
    return "supervisor"


def route_start(state: RunState) -> str:
    """Phase 4 resume logic. On a fresh run every field below is empty, so
    this always lands on 'planner' — identical to the old fixed edge. On a
    *resumed* run (state loaded from Redis after a crash), this skips
    straight past whatever's already done instead of redoing it:
      - report already written -> nothing left to do, go straight to END
      - plan exists -> skip planner (don't re-plan, don't re-spend tokens)
      - plan exists but sub-questions remain -> resume researching
      - plan exists and all sub-questions resolved -> resume at writer
    """
    if state.report is not None:
        return END
    if state.plan is None:
        return "planner"
    if _next_sub_question(state) is not None:
        return "researcher"
    return "writer"


# --------------------------------------------------------------- graph ----

def build_graph():
    graph = StateGraph(RunState)

    graph.add_node("planner", planner_node)
    graph.add_node("researcher", researcher_node)
    graph.add_node("supervisor", supervisor_node)
    graph.add_node("writer", writer_node)

    graph.add_conditional_edges(START, route_start,
                                 {"planner": "planner", "researcher": "researcher",
                                  "writer": "writer", END: END})
    graph.add_edge("planner", "researcher")
    graph.add_conditional_edges("researcher", route_after_researcher,
                                 {"supervisor": "supervisor", "writer": "writer"})
    graph.add_conditional_edges("supervisor", route_after_supervisor,
                                 {"researcher": "researcher", "writer": "writer"})
    graph.add_edge("writer", END)

    return graph.compile()


research_graph = build_graph()