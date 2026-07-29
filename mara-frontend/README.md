# Multi-Agent Research Assistant — Frontend

A React + Vite interface for the Multi-Agent Research Assistant FastAPI backend.
Ask a question, watch the Planner → Researcher → Supervisor → Writer relay work
in real time over SSE, and read a cited report with its full execution trace.

The backend is **not** modified by anything in this repo. This app is a pure
client of the four existing endpoints.

---

## Quick start

```bash
npm install
cp .env.example .env      # point VITE_PROXY_TARGET at your FastAPI server
npm run dev               # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with the API proxy enabled |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the built output locally |
| `npm run lint` | ESLint, zero warnings tolerated |
| `npm test` | Runs the payload-adapter checks (no browser needed) |

---

## Configuration

| Variable | When | Meaning |
| --- | --- | --- |
| `VITE_API_BASE_URL` | production | Absolute origin of the deployed backend, e.g. `https://api.example.com`. Leave **empty** in development. |
| `VITE_PROXY_TARGET` | development | Where the Vite dev server proxies `/research` to. Defaults to `http://127.0.0.1:8000`. |
| `VITE_POLL_INTERVAL` | both | Milliseconds between fallback status polls when SSE is unavailable. Defaults to `2500`. |

### Why the proxy matters

`EventSource` cannot send custom headers and is strict about origins. In
development the app leaves `VITE_API_BASE_URL` empty so every request —
including the SSE stream — is same-origin and passes through Vite's proxy. No
CORS configuration is needed locally.

In production you set `VITE_API_BASE_URL` to the real backend origin, and your
FastAPI app must allow that origin:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend.example.com"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

If you sit behind Nginx, disable buffering on the stream route or events will
arrive in bursts:

```nginx
location /research {
    proxy_pass http://127.0.0.1:8000;
    proxy_buffering off;
    proxy_cache off;
    add_header X-Accel-Buffering no;
}
```

---

## Endpoints used

| Call | Used by |
| --- | --- |
| `POST /research` | Home page and the Research launcher. Reads `run_id` from the response. |
| `GET /research/{run_id}` | Hydrates a run on load, and is the polling fallback. |
| `GET /research/{run_id}/stream` | Live progress via `EventSource`. |
| `GET /research/{run_id}/trace` | The Trace page. |

### Connection behaviour

1. On opening a run, the app first reads `GET /research/{run_id}`. A finished
   run renders immediately — reloading a completed report never re-runs it.
2. If the run is still executing, `EventSource` attaches to the stream.
3. If the stream fails three times or closes unexpectedly, the app falls back to
   polling the status endpoint and says so in a toast rather than stalling.
4. On a terminal event it closes the stream and re-reads the status endpoint
   once, so the final report is always the authoritative server copy.

---

## Adapting to your payload shapes

**This is the one file you may need to edit.**

`src/services/normalize.js` maps whatever your backend sends onto the single
shape the UI reads. It already accepts the common variants:

- **Report** — `report`, `final_report`, `answer`, `result.final_report`, `report.content`, …
- **Tokens** — `tokens_used`, `usage.total_tokens`, or `prompt_tokens` + `completion_tokens`, or `input_tokens` + `output_tokens`
- **Agent** — `agent`, `node`, `node_name`, `role`, plus synonyms (`critic` → Supervisor, `retriever` → Researcher, `synthesizer` → Writer)
- **Status** — `in_progress`, `succeeded`, `done`, `canceled`, … collapsed to `queued` / `running` / `completed` / `failed` / `cancelled`
- **Sources** — `sources`, `citations`, `references`, `documents`, `search_results`; falls back to parsing markdown links out of the report when nothing structured is returned

If a field of yours isn't listed, add it to the relevant alias array. Nothing
else in the app needs to change.

Verify your changes without a browser:

```bash
npm test
```

`scripts/check-normalizers.mjs` runs 30 assertions against representative
payload shapes. Add a case matching your real response and it will tell you
whether the adapter picks it up.

### Token accounting

Backends report tokens either as a running total or as a per-step delta. The
stream hook treats a value at or above the current total as cumulative, and
anything smaller as a delta to add. If yours is always one or the other, the
logic is a few lines in `useResearchStream.js` under `handleEvent`.

---

## Project structure

```
src/
├── components/     Reusable UI. AgentPipeline and ProgressTimeline are the
│                   two that carry the live-run behaviour.
├── pages/          Home, Research (launcher + run view), Trace, NotFound
├── hooks/          useResearchStream (SSE engine), useTrace, useElapsedTime,
│                   useTypewriter, useTheme, useToast, useMediaQuery, …
├── services/       api.js (axios + endpoints), normalize.js (adapters),
│                   format.js (durations, counts, hostnames)
├── context/        Theme, Toast, Research history
└── styles/         Tailwind layers, glass utilities, motion primitives
```

### Routes

| Path | Page |
| --- | --- |
| `/` | Landing page with the hero and start-research section |
| `/research` | Empty workspace for starting a run |
| `/research/:runId` | Live run: report, progress and sources tabs |
| `/trace/:runId` | Full internal execution trace |

---

## Design system

Your brief pinned the blue-purple gradient and glassmorphism, so the free
choices went elsewhere.

**The signature element:** each agent owns one stop of the brand gradient —
Planner `#2563EB`, Researcher `#6366F1`, Supervisor `#8B5CF6`, Writer
`#C026D3`. The pipeline is a single thread that fills through those stops as
the baton passes, so the timeline *is* the brand gradient rather than
decoration layered on top of it. The same four colours identify agents
everywhere else: timeline badges, trace filters, source cards.

**Type:** Space Grotesk (display), Plus Jakarta Sans (body), JetBrains Mono
(run IDs, token counts, trace payloads). Loaded from Google Fonts in
`index.html`.

**Quality floor:** responsive to 320px, visible keyboard focus rings, a skip
link, `aria-live` toasts, and `prefers-reduced-motion` respected throughout —
including the typewriter, which renders static text instead of animating.

---

## Run history

The sidebar keeps a local index of runs you have started (run id, question,
last known status) in `localStorage`. It is a convenience for getting back to a
report — all run *content* is always read from the backend. Clearing it loses
nothing that the server holds.

---

## Deploying

Any static host works. `vercel.json` and `public/_redirects` are included so
Vercel and Netlify serve `index.html` for client-side routes.

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
# then deploy dist/
```

---

## Known gaps

- The report tab renders whatever markdown the Writer returns. Inline `[3]`
  markers are turned into anchors that scroll to the matching source card; if
  your Writer uses a different citation convention, adjust `linkCitations` in
  `MarkdownReport.jsx`.
- There is no run-cancellation control, because the API has no cancel endpoint.
  Add one and the Research page has an obvious place for the button.
