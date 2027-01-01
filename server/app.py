"""Serves the built website and the coaching API from one Cloud Run service."""

from __future__ import annotations

import os
from pathlib import Path

import anthropic
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

from .coaching import CoachingIn, CoachingUnavailable, write_coaching

DEFAULT_WEB_DIR = Path(__file__).parent.parent / "web" / "dist"


def create_app(client: anthropic.AsyncAnthropic | None, web_dir: Path) -> FastAPI:
    app = FastAPI(title="PerfectMove", docs_url=None, redoc_url=None, openapi_url=None)
    web_root = web_dir.resolve()

    @app.get("/api/health")
    def health():
        return {"ok": True}

    @app.get("/api/config")
    def config():
        return {"coaching": client is not None}

    @app.post("/api/coaching")
    async def coaching(request: CoachingIn):
        if client is None:
            raise HTTPException(503, "Coaching is not configured")
        try:
            return {"text": await write_coaching(client, request)}
        except CoachingUnavailable:
            raise HTTPException(503, "Coaching is not available right now") from None

    @app.get("/{path:path}")
    def website(path: str):
        if path.startswith("api/"):
            raise HTTPException(404)
        file = (web_root / path).resolve()
        if file.is_file() and file.is_relative_to(web_root):
            # File names in assets/ contain a content hash.
            cache = "public, max-age=31536000, immutable" if path.startswith("assets/") else "no-cache"
            return FileResponse(file, headers={"Cache-Control": cache})
        if Path(path).suffix:
            raise HTTPException(404)
        # Page addresses such as /exercises/deadlift are handled by the browser.
        return FileResponse(web_root / "index.html", headers={"Cache-Control": "no-cache"})

    return app


def app_factory() -> FastAPI:
    key = os.environ.get("ANTHROPIC_API_KEY")
    client = anthropic.AsyncAnthropic(api_key=key, timeout=45, max_retries=1) if key else None
    return create_app(client, Path(os.environ.get("PERFECTMOVE_WEB_DIR", DEFAULT_WEB_DIR)))
