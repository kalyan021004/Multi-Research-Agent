"""
Central config. Everything that should be tunable without touching agent
logic lives here — especially the budget knobs from Phase 2.
"""
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Budgets:
    max_sub_questions: int = 6
    max_searches_per_sub_question: int = 4
    max_revision_passes: int = 1          # supervisor may send work back exactly once
    max_total_tokens: int = 200_000
    wall_clock_seconds: int = 300         # 5 minute ceiling -> "Done when" target
    max_results_per_domain: int = 2
    min_extracted_chars: int = 200        # below this, treat page as paywalled/blocked


GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "")
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

# Groq model ids. Use a bigger model for planning/writing (needs judgment),
# a fast/cheap one for the supervisor (runs once per sub-question, high volume).
PLANNER_MODEL = os.environ.get("PLANNER_MODEL", "llama-3.3-70b-versatile")
RESEARCHER_MODEL = os.environ.get("RESEARCHER_MODEL", "llama-3.3-70b-versatile")
WRITER_MODEL = os.environ.get("WRITER_MODEL", "llama-3.3-70b-versatile")
SUPERVISOR_MODEL = os.environ.get("SUPERVISOR_MODEL", "llama-3.1-8b-instant")

BUDGETS = Budgets()