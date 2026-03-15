"""
TASK-1 — Domain Clinical Context Loader
Backend endpoint to get domain text for all 20 clinical domains.
"""
import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api", tags=["domains"])

_DOMAIN_CONTEXT_PATH = Path(__file__).resolve().parent.parent / "data" / "domain_context.json"


def _load_domain_context():
    if not _DOMAIN_CONTEXT_PATH.exists():
        return {}
    with open(_DOMAIN_CONTEXT_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


@router.get("/domains")
def list_domains():
    """Return list of all 20 domain IDs."""
    ctx = _load_domain_context()
    return {"domains": list(ctx.keys())}


@router.get("/domains/{domain_id}")
def get_domain_context(domain_id: str):
    """Return clinical context (question + description) for a domain. TASK-1."""
    ctx = _load_domain_context()
    domain_id = domain_id.replace("%20", " ").replace("+", " ")
    if domain_id not in ctx:
        raise HTTPException(status_code=404, detail=f"Domain not found: {domain_id}")
    return ctx[domain_id]
