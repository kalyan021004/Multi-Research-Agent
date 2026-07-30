"""
Phase 1: three specialists, each a prompt + tool set + output schema.
Phase 2: supervisor review logic (routing/budget enforcement lives in graph.py).

Test each function alone before graph.py wires them together — that's the
Phase 1 debugging advice from the guide, and it holds for this code too:
call planner_agent() directly on a few questions and read the sub-questions
before you ever run the full graph.
"""
from __future__ import annotations

import json
import time

from groq import Groq

from .config import GROQ_API_KEY, PLANNER_MODEL, RESEARCHER_MODEL, WRITER_MODEL, SUPERVISOR_MODEL
from .schemas import (
    Plan, SubQuestion, Finding, Report, Citation, SearchStatus, new_id,
)
from .search_tool import SearchTool

_client = Groq(api_key=GROQ_API_KEY)


def _call_json(model: str, system: str, user: str, max_tokens: int = 2000) -> dict:
    """Force structured JSON output using Groq's OpenAI-compatible
    chat.completions endpoint with response_format=json_object. Groq's
    JSON mode requires the word 'json' to appear somewhere in the prompt,
    hence the system suffix below."""
    resp = _client.chat.completions.create(
        model=model,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system + "\n\nRespond with ONLY a valid json object, no prose, no markdown fences."},
            {"role": "user", "content": user},
        ],
    )
    text = resp.choices[0].message.content.strip()
    tokens = resp.usage.total_tokens if resp.usage else 0
    return json.loads(text), tokens


# ---------------------------------------------------------------- planner --

PLANNER_SYSTEM = """You are the planning stage of a research pipeline.
Given a research question, break it into 3-6 independent, specific
sub-questions that together cover the question. Each sub-question must be
answerable by web search. Avoid overlap between sub-questions.

Output schema:
{"sub_questions": ["...", "...", ...]}
"""


def planner_agent(run_id: str, question: str) -> tuple[Plan, int]:
    data, tokens = _call_json(PLANNER_MODEL, PLANNER_SYSTEM, question)
    sub_qs = [SubQuestion(question=q) for q in data["sub_questions"]]
    return Plan(run_id=run_id, original_question=question, sub_questions=sub_qs), tokens


# -------------------------------------------------------------- researcher --

# With this:
RESEARCHER_SYSTEM = """You are the research stage of a research pipeline.
You are given ONE sub-question and a set of search result excerpts, each
tagged with its source URL. Extract EVERY distinct claim that is directly
supported by the excerpts and relevant to the sub-question — do not limit
yourself to one claim per sub-question. If multiple sources each contain a
useful, distinct fact, extract all of them. Aim for 2-5 findings per
sub-question when the material supports it; extract fewer only if the
sources are genuinely thin or repetitive. Do not use outside knowledge.

Output schema:
{"findings": [{"claim": "...", "source_url": "..."}]}

If the excerpts don't support any claim, return {"findings": []}.
"""


def researcher_agent(sub_question: SubQuestion, search_tool: SearchTool
                       ) -> tuple[list[Finding], SearchStatus, int]:
    results = search_tool.search_deduped(sub_question.question)

    if results and results[0].status != SearchStatus.ok:
        return [], results[0].status, 0

    excerpts = []
    for r in results:
        full_text = search_tool.fetch_and_extract(r.url)
        text = full_text if full_text else r.snippet
        excerpts.append(f"SOURCE: {r.url}\nCONTENT: {text[:1500]}")

    if not excerpts:
        return [], SearchStatus.no_results, 0

    user_msg = f"Sub-question: {sub_question.question}\n\n" + "\n\n---\n\n".join(excerpts)
    data, tokens = _call_json(RESEARCHER_MODEL, RESEARCHER_SYSTEM, user_msg, max_tokens=2200)

    findings = [
        Finding(
            sub_question_id=sub_question.id,
            claim=f["claim"],
            source_url=f["source_url"],
            snippet=next((r.snippet for r in results if r.url == f["source_url"]), ""),
        )
        for f in data.get("findings", [])
    ]
    return findings, SearchStatus.ok, tokens


# ------------------------------------------------------------- supervisor --

SUPERVISOR_SYSTEM = """You are the supervisor of a research pipeline.
You are given the original plan's sub-questions and the findings gathered
so far for ONE sub-question. Decide if it is sufficiently answered.

Output schema:
{"decision": "sufficient" | "revise", "reason": "..."}

Only choose "revise" if findings are empty, contradictory, or clearly do
not address the sub-question. Prefer "sufficient" otherwise — this system
allows only ONE revision pass, so be decisive.
"""


def supervisor_review(sub_question: SubQuestion, findings: list[Finding]
                        ) -> tuple[str, int]:
    findings_text = "\n".join(f"- {f.claim} ({f.source_url})" for f in findings) or "(none)"
    user_msg = f"Sub-question: {sub_question.question}\n\nFindings:\n{findings_text}"
    data, tokens = _call_json(SUPERVISOR_MODEL, SUPERVISOR_SYSTEM, user_msg, max_tokens=300)
    return data.get("decision", "sufficient"), tokens


# ------------------------------------------------------------------ writer --

# With this:
WRITER_SYSTEM = """You are the writing stage of a research pipeline.
Given the original question and a list of findings (each with an id and a
source URL), write a well-organized, substantive markdown report — several
paragraphs covering distinct aspects of the question, not a single summary
paragraph. Synthesize connections between findings rather than just listing
them one after another. Use markdown headers to separate major sections
when the findings span multiple sub-topics. EVERY factual claim must cite
a finding id in square brackets, e.g. [fnd_a1b2c3d4]. Do not invent
findings or cite ids not provided. If findings are sparse for part of the
question, say so explicitly rather than padding with unsupported content.
You must incorporate the large majority of the provided findings into the
report — do not silently drop findings for brevity. If the question spans
multiple sub-topics, use a markdown header per sub-topic and make sure
each sub-topic's findings are represented, not just one or two topics.

Output schema:
{
  "title": "...",
  "summary": "2-3 sentence executive summary",
  "body_markdown": "full report body with [finding_id] citations inline",
  "citations": [{"claim": "...", "finding_id": "..."}]
}
"""

def writer_agent(question: str, findings: list[Finding]) -> tuple[Report, int]:
    findings_text = "\n".join(
        f"id={f.id} | source={f.source_url} | claim={f.claim}" for f in findings
    )
    user_msg = f"Original question: {question}\n\nAvailable findings:\n{findings_text}"
    data, tokens = _call_json(WRITER_MODEL, WRITER_SYSTEM, user_msg, max_tokens=6000)

    valid_ids = {f.id for f in findings}
    citations = [
        Citation(**c) for c in data.get("citations", [])
        if c.get("finding_id") in valid_ids
    ]

    report = Report(
        title=data["title"],
        summary=data["summary"],
        body_markdown=data["body_markdown"],
        citations=citations,
    )
    return report, tokens


def validate_citations(report: Report, findings: list[Finding]) -> bool:
    """Phase 5 requirement: every citation must resolve to a finding that
    was actually retrieved. Called by the writer node; on failure the
    graph regenerates rather than shipping an unsupported claim."""
    valid_ids = {f.id for f in findings}
    return all(c.finding_id in valid_ids for c in report.citations)