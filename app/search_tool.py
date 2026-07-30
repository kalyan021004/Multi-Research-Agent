"""
Phase 3: "Give the researcher live search with source tracking."
"""
from __future__ import annotations

import time
from urllib.parse import urlparse

import httpx

from .config import TAVILY_API_KEY, BUDGETS
from .schemas import SearchResult, SearchStatus

TAVILY_URL = "https://api.tavily.com/search"
MAX_PAGE_BYTES = 2_000_000  # 2MB cap — guards against huge pages/PDFs blowing up memory


class SearchTool:
    def __init__(self, api_key: str = TAVILY_API_KEY, timeout: float = 15.0):
        self.api_key = api_key
        self.timeout = timeout

    def search(self, query: str, max_results: int = 5, _retried: bool = False) -> list[SearchResult]:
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
            return [SearchResult(url="", title="", snippet="", status=SearchStatus.timed_out)]
        except httpx.HTTPError:
            return [SearchResult(url="", title="", snippet="", status=SearchStatus.error)]

        if resp.status_code == 429:
            return [SearchResult(url="", title="", snippet="", status=SearchStatus.rate_limited)]
        if resp.status_code >= 400:
            return [SearchResult(url="", title="", snippet="", status=SearchStatus.error)]

        data = resp.json()
        raw = data.get("results", [])
        if not raw:
            return [SearchResult(url="", title="", snippet="", status=SearchStatus.no_results)]

        return [
            SearchResult(url=r.get("url", ""), title=r.get("title", ""),
                         snippet=r.get("content", "")[:500], status=SearchStatus.ok)
            for r in raw
        ]

    def fetch_and_extract(self, url: str) -> str | None:
        """Fetch the actual page. Streams the response and aborts once
        MAX_PAGE_BYTES is exceeded, instead of loading an arbitrarily
        large body into memory via resp.text — this is what was causing
        the Render memory-limit restarts."""
        try:
            with httpx.stream("GET", url, timeout=self.timeout, follow_redirects=True,
                               headers={"User-Agent": "research-assistant/1.0"}) as resp:
                if resp.status_code in (402, 403):
                    return None
                if resp.status_code >= 400:
                    return None

                content_length = resp.headers.get("content-length")
                if content_length and int(content_length) > MAX_PAGE_BYTES:
                    return None  # declared size already too big — skip before downloading

                chunks = bytearray()
                for chunk in resp.iter_bytes():
                    chunks.extend(chunk)
                    if len(chunks) > MAX_PAGE_BYTES:
                        return None  # grew too large mid-download — abort, don't keep buffering

                html = chunks.decode(resp.encoding or "utf-8", errors="replace")
        except httpx.TimeoutException:
            return None
        except httpx.HTTPError:
            return None

        extracted = self._extract_text(html)
        if extracted is None or len(extracted) < BUDGETS.min_extracted_chars:
            return None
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
        raw = self.search(query, max_results=BUDGETS.max_searches_per_sub_question * 2)
        seen_urls: set[str] = set()
        domain_counts: dict[str, int] = {}
        deduped: list[SearchResult] = []

        for r in raw:
            if r.status != SearchStatus.ok:
                return raw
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