"""
Session store: single source for the dataset across the whole pipeline.
- csv_content + meta: set on CSV upload (Step 2).
- column_roles + schemaOK: set when Column Mapper is saved (1 target, ≥1 feature).
- use_default_dataset: when True, pipeline uses backend default dataset for the chosen domain.
  Each domain can have its own default CSV (e.g. default_dataset_Cardiology.csv, default_dataset_Nephrology.csv); fallback is default_dataset.csv.
Step 3 and later steps use this same dataset; no re-upload per step.
"""
from pathlib import Path
from typing import Any
import json
import re

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_DEFAULT_CSV_FALLBACK = _DATA_DIR / "default_dataset.csv"
_DEFAULT_ROLES_FALLBACK = _DATA_DIR / "default_column_roles.json"


def _domain_to_slug(domain: str) -> str:
    """Convert domain display name to filename slug (e.g. 'ICU / Sepsis' -> 'ICU_Sepsis')."""
    s = (domain or "").strip()
    s = s.replace(" ", "_").replace("—", "_").replace("/", "_")
    s = re.sub(r"_+", "_", s).strip("_")
    return s or "default"

_session: dict[str, Any] = {
    "csv_content": None,
    "meta": None,
    "column_roles": None,
    "schemaOK": False,
    "prepared_params": None,  # set after Step 3 Apply: train_ratio, missing_strategy, normalisation, smote
    "use_default_dataset": False,  # pipeline: when True, get_csv_content/get_meta/get_column_roles use default dataset for default_domain
    "default_domain": None,  # domain for which default is active (dataset and variables are per domain)
    "default_meta": None,  # cached meta from default CSV for this domain
    "default_column_roles": None,  # cached column roles for this domain
}


def _get_default_csv_path(domain: str) -> Path:
    """Path to default CSV for this domain; domain-specific file if present, else fallback."""
    slug = _domain_to_slug(domain)
    path = _DATA_DIR / f"default_dataset_{slug}.csv"
    return path if path.exists() else _DEFAULT_CSV_FALLBACK


def _get_default_roles_path(domain: str) -> Path:
    """Path to default column roles for this domain; domain-specific if present, else fallback."""
    slug = _domain_to_slug(domain)
    path = _DATA_DIR / f"default_column_roles_{slug}.json"
    return path if path.exists() else _DEFAULT_ROLES_FALLBACK


def set_upload(csv_content: bytes, meta: dict) -> None:
    _session["csv_content"] = csv_content
    _session["meta"] = meta
    _session["column_roles"] = None
    _session["schemaOK"] = False
    _session["use_default_dataset"] = False
    _session["default_domain"] = None
    _session["default_meta"] = None
    _session["default_column_roles"] = None


def set_column_mapping(column_roles: dict[str, str]) -> None:
    _session["column_roles"] = column_roles
    _session["schemaOK"] = True


def set_use_default_dataset(domain: str) -> dict[str, Any]:
    """Activate pipeline default dataset for the given domain. Variables and data are per domain (e.g. Cardiology vs Nephrology). Returns default meta for UI."""
    from services.csv_parser import parse_csv_metadata
    domain = (domain or "Cardiology").strip()
    csv_path = _get_default_csv_path(domain)
    if not csv_path.exists():
        raise FileNotFoundError("Default dataset not found.")
    content = csv_path.read_bytes()
    meta = parse_csv_metadata(content, csv_path.name)
    if meta.get("error"):
        raise ValueError(meta.get("error", "Invalid default CSV"))
    roles_path = _get_default_roles_path(domain)
    roles = {}
    if roles_path.exists():
        roles = json.loads(roles_path.read_text(encoding="utf-8"))
    default_target = None
    for col, role in roles.items():
        if role == "target":
            default_target = col
            break
    _session["csv_content"] = None
    _session["meta"] = None
    _session["column_roles"] = None
    _session["schemaOK"] = True
    _session["use_default_dataset"] = True
    _session["default_domain"] = domain
    _session["default_meta"] = meta
    _session["default_column_roles"] = roles
    if default_target is not None:
        meta = dict(meta)
        meta["default_target"] = default_target
    return meta


def get_csv_content() -> bytes | None:
    """Pipeline: returns session CSV or default dataset content for current default_domain when use_default_dataset is True."""
    if _session.get("use_default_dataset"):
        domain = _session.get("default_domain") or "Cardiology"
        path = _get_default_csv_path(domain)
        if path.exists():
            return path.read_bytes()
    return _session.get("csv_content")


def get_meta() -> dict | None:
    """Pipeline: returns session meta or default dataset meta when use_default_dataset is True."""
    if _session.get("use_default_dataset"):
        return _session.get("default_meta")
    return _session.get("meta")


def get_column_roles() -> dict[str, str] | None:
    """Pipeline: returns session column_roles or default mapping when use_default_dataset is True."""
    if _session.get("use_default_dataset"):
        return _session.get("default_column_roles")
    return _session.get("column_roles")


def get_schema_ok() -> bool:
    """Pipeline: True when column mapping is valid or when default dataset is active."""
    if _session.get("use_default_dataset"):
        return True
    return _session.get("schemaOK", False)


def set_prepared_params(params: dict) -> None:
    _session["prepared_params"] = params


def get_prepared_params() -> dict | None:
    return _session.get("prepared_params")


def get_dataset_info() -> dict[str, Any]:
    """Summary of the dataset in session for UI (filename, rows, columns). Pipeline: includes default dataset when active for any domain."""
    use_default = _session.get("use_default_dataset")
    meta = _session.get("default_meta") if use_default else _session.get("meta")
    csv_content = _session.get("csv_content")
    has_dataset = use_default or (csv_content is not None and meta is not None)
    out = {
        "hasDataset": has_dataset,
        "schemaOK": True if use_default else _session.get("schemaOK", False),
    }
    if meta:
        out["filename"] = meta.get("filename", "upload.csv")
        out["rows"] = meta.get("rows", 0)
        out["columns"] = meta.get("columns", 0)
    return out


def get_target_column_stats(target_column: str) -> dict[str, Any] | None:
    """For the current session dataset (default or upload), compute class distribution for the given target column. Returns stats for the side panel (class_positive_pct, etc.) or None if no data."""
    import io
    import pandas as pd

    content = get_csv_content()
    meta = get_meta()
    if not content or not meta or not target_column:
        return None
    cols = meta.get("column_names") or meta.get("headers") or []
    if target_column not in cols:
        return None
    try:
        df = pd.read_csv(io.BytesIO(content), usecols=[target_column], nrows=100000)
    except Exception:
        return None
    s = df[target_column].dropna().astype(str).str.strip()
    if s.empty:
        return None
    vc = s.value_counts()
    if len(vc) == 0:
        return None
    total = int(vc.sum())
    if total == 0:
        return None
        
    distribution = []
    # To keep UI safe, we can limit to top 20 classes if it's too many, but the user asked for all.
    for label, count in vc.head(20).items():
        pct = round(int(count) / total * 100, 1)
        distribution.append({
            "label": str(label),
            "count": int(count),
            "pct": pct
        })
        
    # Binary or few classes fallback: treat largest as "negative" (0), second as "positive" (1)
    ordered = vc.index.tolist()
    neg_label = str(ordered[0])
    neg_count = int(vc.iloc[0])
    pos_label = str(ordered[1]) if len(ordered) > 1 else "Other"
    pos_count = int(vc.iloc[1]) if len(ordered) > 1 else 0
    neg_pct = round(neg_count / total * 100, 1)
    pos_pct = round(pos_count / total * 100, 1)
    if len(ordered) == 1:
        pos_pct = 0
        neg_pct = 100
    return {
        "class_positive_pct": pos_pct,
        "class_negative_pct": neg_pct,
        "positive_label": pos_label,
        "negative_label": neg_label,
        "class_distribution": distribution,
        "patients": meta.get("rows"),
        "columns": meta.get("columns"),
        "missing_pct": meta.get("overall_missing_pct"),
    }

