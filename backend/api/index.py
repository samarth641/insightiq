"""Vercel Python serverless entrypoint.

Vercel's @vercel/python runtime serves the ASGI application exposed as `app`.
All routes are rewritten to this function (see backend/vercel.json), so the
FastAPI app receives the original request path.
"""
from app.main import app  # noqa: F401
