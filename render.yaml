# uv's official base image — has uv preinstalled, avoids a separate pip-install-uv step
# Pinned to match your pyproject.toml's requires-python = ">=3.14"
FROM ghcr.io/astral-sh/uv:python3.14-bookworm-slim

WORKDIR /code

# System deps trafilatura sometimes needs for parsing
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency files first so this layer is cached unless deps actually change
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# Now copy the actual application code
COPY app ./app

# Sync again to install the project itself (fast — deps are already cached above)
RUN uv sync --frozen --no-dev

EXPOSE 8000

# Render (and most PaaS) inject $PORT at runtime — don't hardcode 8000 in prod.
# Adjust "app.api:app" below if your FastAPI instance lives somewhere else
# (check main.py / app/api.py for the actual variable name — should be `app = FastAPI(...)`).
CMD ["sh", "-c", "uv run uvicorn app.api:app --host 0.0.0.0 --port ${PORT:-8000}"]