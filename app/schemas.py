"""
Phase 1: "A specialist is a prompt plus a tool set plus an output schema."
These are the hand-off contracts between Planner -> Researcher -> Writer,
and the record types that make the trace endpoint (Phase 5) possible.
"""
from __future__ import annotations

import time
import uuid
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


class SubQuestionStatus(str, Enum):
    pending = "pending"
    researching = "researching"
    answered = "answered"
    revise = "revise"          # supervisor sent it back once
    failed = "failed"


class SearchStatus(str, Enum):
    ok = "ok"
    no_results = "no_results"
    rate_limited = "rate_limited"
    paywalled = "paywalled"
    timed_out = "timed_out"
    error = "error"


class SubQuestion(BaseModel):
    id: str = Field(default_factory=lambda: new_id("sq"))
    question: str
    status: SubQuestionStatus = SubQuestionStatus.pending
    revision_count: int = 0


class Plan(BaseModel):
    run_id: str
    original_question: str
    sub_questions: list[SubQuestion]


class Finding(BaseModel):
    """A single sourced claim. Findings without provenance are unusable
    in the writer step — this schema makes that impossible to skip."""
    id: str = Field(default_factory=lambda: new_id("fnd"))
    sub_question_id: str
    claim: str
    source_url: str
    snippet: str
    retrieved_at: float = Field(default_factory=time.time)


class SearchResult(BaseModel):
    url: str
    title: str
    snippet: str
    status: SearchStatus = SearchStatus.ok


class Citation(BaseModel):
    claim: str
    finding_id: str


class Report(BaseModel):
    title: str
    summary: str
    body_markdown: str
    citations: list[Citation]


class StepLogEntry(BaseModel):
    """One row of the trace. This is what you open instead of describing
    a debugging session when an interviewer asks how you'd find a bad
    answer's root cause."""
    step: int
    node: str
    input_summary: str
    output_summary: str
    tool_calls: list[str] = Field(default_factory=list)
    tokens_used: int = 0
    latency_ms: float = 0.0
    timestamp: float = Field(default_factory=time.time)


class RunStatus(str, Enum):
    queued = "queued"
    planning = "planning"
    researching = "researching"
    reviewing = "reviewing"
    writing = "writing"
    done = "done"
    failed = "failed"


class RunState(BaseModel):
    """The single source of truth passed through every LangGraph node,
    and the object persisted to Redis after every node (Phase 4)."""
    run_id: str
    question: str
    status: RunStatus = RunStatus.queued
    plan: Optional[Plan] = None
    current_sub_question_id: Optional[str] = None
    findings: list[Finding] = Field(default_factory=list)
    report: Optional[Report] = None
    step_log: list[StepLogEntry] = Field(default_factory=list)
    tokens_used: int = 0
    cost_usd: float = 0.0
    started_at: float = Field(default_factory=time.time)
    error: Optional[str] = None

    def next_step(self, node: str, input_summary: str, output_summary: str,
                   tool_calls: Optional[list[str]] = None,
                   tokens_used: int = 0, latency_ms: float = 0.0) -> None:
        self.step_log.append(StepLogEntry(
            step=len(self.step_log) + 1,
            node=node,
            input_summary=input_summary[:500],
            output_summary=output_summary[:500],
            tool_calls=tool_calls or [],
            tokens_used=tokens_used,
            latency_ms=latency_ms,
        ))
        self.tokens_used += tokens_used