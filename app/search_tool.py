"""
Phase 3: "Give the researcher live search with source tracking."

Key decisions from the guide baked in here:
- fetch + extract the page rather than trusting search snippets
- dedupe by URL, cap results per domain
- every failure path is a structured status, never a raised exception
  that would kill the LangGraph run
"""
from __future__ import annotations

import time
import time
from urllib.parse import urlparse

import httpx

from .config import TAVILY_API_KEY, BUDGETS
from .schemas import SearchResult, SearchStatus

TAVILY_URL = "https://api.tavily.com/search"


class SearchTool:
    def __init__(self, api_key: str = TAVILY_API_KEY, timeout: float = 15.0):
        self.api_key = api_key
        self.timeout = timeout

    def search(self, query: str, max_results: int = 5, _retried: bool = False) -> list[SearchResult]:
        """Raw search. Never raises — returns a single SearchResult carrying
        a failure status if anything goes wrong, so the supervisor can
        route around it instead of the run crashing. One retry on timeout
        only — retrying rate limits or 4xx errors just wastes the budget."""
        try:
            resp = httpx.post(
                TAVILY_URL,
                json={
                    "api_key": self.api_key,
                    "query": query,
                    "max_results": max_results,
                    "search_depth": "advanced",
                },
                timeout=self.timeout,
            )
        except httpx.TimeoutException:
            if not _retried:
                time.sleep(1.0)
                return self.search(query, max_results, _retried=True)
            return [SearchResult(url="", title="", snippet="",
                                  status=SearchStatus.timed_out)]
        except httpx.HTTPError:
            return [SearchResult(url="", title="", snippet="",
                                  status=SearchStatus.error)]

        if resp.status_code == 429:
            return [SearchResult(url="", title="", snippet="",
                                  status=SearchStatus.rate_limited)]
        if resp.status_code >= 400:
            return [SearchResult(url="", title="", snippet="",
                                  status=SearchStatus.error)]

        data = resp.json()
        raw = data.get("results", [])
        if not raw:
            return [SearchResult(url="", title="", snippet="",
                                  status=SearchStatus.no_results)]

        return [
            SearchResult(
                url=r.get("url", ""),
                title=r.get("title", ""),
                snippet=r.get("content", "")[:500],
                status=SearchStatus.ok,
            )
            for r in raw
        ]

    def fetch_and_extract(self, url: str) -> str | None:
        """Fetch the actual page instead of trusting the search snippet,
        which is truncated and often misleading. Returns None on any
        failure — explicit blocks (403/402), or an implicit paywall
        (page loads fine but extraction yields almost nothing, which is
        the common case for sites that render a subscribe wall over the
        real content). Callers fall back to the search snippet on None."""
        try:
            resp = httpx.get(url, timeout=self.timeout, follow_redirects=True,
                              headers={"User-Agent": "research-assistant/1.0"})
            if resp.status_code in (402, 403):
                return None
            if resp.status_code >= 400:
                return None
        except httpx.TimeoutException:
            return None
        except httpx.HTTPError:
            return None

        extracted = self._extract_text(resp.text)
        if extracted is None or len(extracted) < BUDGETS.min_extracted_chars:
            return None  # too little text = probably paywalled/blocked
        return extracted

    @staticmethod
    def _extract_text(html: str) -> str | None:
        try:
            import trafilatura
            return trafilatura.extract(html)
        except ImportError:
            import re
            text = re.sub(r"<[^>]+>", " ", html)
            return re.sub(r"\s+", " ", text)[:5000]

    def search_deduped(self, query: str) -> list[SearchResult]:
        """Dedup by URL, cap results per domain so a single site can't
        dominate a report."""
        raw = self.search(query, max_results=BUDGETS.max_searches_per_sub_question * 2)
        seen_urls: set[str] = set()
        domain_counts: dict[str, int] = {}
        deduped: list[SearchResult] = []

        for r in raw:
            if r.status != SearchStatus.ok:
                return raw  # propagate the failure status as-is
            if r.url in seen_urls:
                continue
            domain = urlparse(r.url).netloc
            if domain_counts.get(domain, 0) >= BUDGETS.max_results_per_domain:
                continue
            seen_urls.add(r.url)
            domain_counts[domain] = domain_counts.get(domain, 0) + 1
            deduped.append(r)
            if len(deduped) >= BUDGETS.max_searches_per_sub_question:
                break

        return deduped