"""
TASK-4, TASK-5 — CSV File Upload Handler & Parse Dataset and Extract Metadata
"""
import io
from typing import Any

import numpy as np
import pandas as pd


def parse_csv_metadata(content: bytes, filename: str = "upload.csv") -> dict[str, Any]:
    """
    Parse CSV from bytes and return metadata: columns, row count, dtypes, missing %.
    Invalid CSV format raises; caller gets result["error"].
    """
    try:
        df = pd.read_csv(io.BytesIO(content), nrows=10000)
    except Exception as e:
        return {"error": str(e), "columns": 0, "rows": 0}

    # Treat empty string as missing
    df = df.replace(r"^\s*$", np.nan, regex=True)

    cols = list(df.columns)
    rows = len(df)
    dtypes = df.dtypes.astype(str).to_dict()
    missing_pct = (df.isna().sum() / len(df) * 100).round(1).to_dict() if rows > 0 else {}
    total_cells = rows * len(cols) if cols else 0
    total_missing = int(df.isna().sum().sum()) if rows > 0 else 0
    overall_missing_pct = round(total_missing / total_cells * 100, 1) if total_cells else 0

    return {
        "filename": filename,
        "columns": len(cols),
        "column_names": cols,
        "rows": rows,
        "dtypes": dtypes,
        "missing_pct": missing_pct,
        "overall_missing_pct": overall_missing_pct,
        "preview": df.head(5).fillna("").to_dict(orient="list"),
    }


def validate_csv_content(meta: dict[str, Any]) -> dict[str, Any]:
    """
    Validate dataset content: minimum 10 rows, at least 1 numeric column, valid CSV (meta from parse).
    Returns { "valid": bool, "errors": list }.
    """
    errors = []
    rows = meta.get("rows", 0)
    if rows < 10:
        errors.append("The dataset must have at least 10 rows. This file has {}.".format(rows))
    dtypes = meta.get("dtypes", {})
    numeric_count = sum(1 for dt in dtypes.values() if _is_numeric_dtype(str(dt)))
    if numeric_count < 1:
        errors.append("The dataset must have at least one numeric column for the model. This file has none.")
    if not meta.get("column_names"):
        errors.append("The file has no columns. It may not be a valid CSV.")
    return {"valid": len(errors) == 0, "errors": errors}


def _is_numeric_dtype(dtype_str: str) -> bool:
    """True if dtype is int or float (suitable for ML model input)."""
    if not dtype_str:
        return False
    s = dtype_str.lower()
    return "int" in s or "float" in s


def validate_column_roles(column_roles: dict[str, str]) -> dict[str, Any]:
    """
    TASK-8 — Column Validation Logic.
    column_roles: { "col_name": "target" | "number" | "category" | "ignore" }
    Requires: exactly one target, at least one feature (number or category).
    Returns { "valid": bool, "errors": list }.
    """
    errors = []
    targets = [c for c, r in column_roles.items() if r and r.lower().strip() == "target"]
    features = [c for c, r in column_roles.items() if r and r.lower().strip() in ("number", "category")]
    if len(targets) == 0:
        errors.append("You must select exactly one target column.")
    if len(targets) > 1:
        errors.append("Only one target column is allowed.")
    if len(features) == 0:
        errors.append("At least one feature column (number or category) is required.")
    return {"valid": len(errors) == 0, "errors": errors}


def validate_column_roles_with_meta(
    column_roles: dict[str, str],
    meta: dict[str, Any] | None,
) -> dict[str, Any]:
    """
    Validate column roles and ensure feature columns are numeric (ML model input).
    Requires: 1 target, ≥1 numeric feature. Non-numeric columns cannot be used as features.
    """
    out = validate_column_roles(column_roles)
    if not out.get("valid"):
        return out
    errors = list(out.get("errors", []))
    if not meta or "dtypes" not in meta:
        return out  # no dtype info, skip type check

    dtypes = meta.get("dtypes", {})
    features = [c for c, r in column_roles.items() if r and r.lower().strip() in ("number", "category")]
    numeric_features = []
    for col in features:
        dtype_str = dtypes.get(col, "")
        if _is_numeric_dtype(dtype_str):
            numeric_features.append(col)
        else:
            errors.append(f"Column '{col}' is not numeric (type: {dtype_str}). Only numeric columns can be used as features.")

    if features and len(numeric_features) == 0:
        errors.append("At least one numeric feature column is required. The dataset has no numeric columns suitable for model input.")
    elif not features:
        pass  # already caught in validate_column_roles

    return {"valid": len(errors) == 0, "errors": errors}
