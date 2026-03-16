"""
TASK-4 — CSV File Upload Handler
TASK-5 — Parse Dataset and Extract Metadata
"""
from fastapi import APIRouter, File, UploadFile, HTTPException
from pydantic import BaseModel

from services.csv_parser import parse_csv_metadata, validate_csv_content
from services.session_store import set_upload, set_column_mapping, set_use_default_dataset, get_schema_ok, get_dataset_info, get_meta, get_target_column_stats

router = APIRouter(prefix="/api", tags=["upload"])

MAX_CSV_BYTES = 50 * 1024 * 1024  # 50 MB


@router.post("/upload/csv")
async def upload_csv(file: UploadFile = File(...)):
    """Accept CSV file, return metadata (columns, rows, missing %, preview). Store in session for pipeline."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed.")
    content = await file.read()
    if len(content) > MAX_CSV_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds 50 MB limit.")
    result = parse_csv_metadata(content, file.filename)
    if result.get("error"):
        raise HTTPException(status_code=400, detail="Invalid CSV format: " + result["error"])
    out = validate_csv_content(result)
    if not out.get("valid"):
        errors = out.get("errors", ["Dataset validation failed."])
        raise HTTPException(status_code=400, detail=errors[0] if errors else "Dataset validation failed.")
    set_upload(content, result)
    return result


class SaveMappingBody(BaseModel):
    column_roles: dict[str, str]


@router.get("/session/schema-ok")
def session_schema_ok():
    """Return whether a valid column mapping has been saved (1 target, ≥1 feature). Step 3 only when true."""
    return {"schemaOK": get_schema_ok()}


@router.get("/session/dataset-info")
def session_dataset_info():
    """Dataset currently in session (uploaded in Step 2 or default dataset, used pipeline-wide). No re-upload per step."""
    return get_dataset_info()


class UseDefaultDatasetBody(BaseModel):
    domain: str = "Cardiology"


@router.post("/session/use-default-dataset")
def use_default_dataset(body: UseDefaultDatasetBody):
    """Pipeline: activate default dataset for the given domain. Same default dataset is used for all 20 domains when user does not upload. Returns meta for UI."""
    try:
        meta = set_use_default_dataset(body.domain)
        return meta
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail="Default dataset not found on server.")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/upload/save-mapping")
def save_mapping(body: SaveMappingBody):
    """Validate (1 target, ≥1 numeric feature) and store column roles. Non-numeric columns cannot be features."""
    from services.csv_parser import validate_column_roles_with_meta
    meta = get_meta()
    out = validate_column_roles_with_meta(body.column_roles, meta)
    if not out.get("valid"):
        errors = out.get("errors", ["Invalid mapping"])
        raise HTTPException(status_code=400, detail=errors[0] if errors else "Invalid mapping")
    set_column_mapping(body.column_roles)
    return {"ok": True, "schemaOK": True}


@router.post("/upload/validate-columns")
async def validate_columns(column_roles: dict[str, str]):
    """TASK-8 — Column validation. Body: { \"col1\": \"target\", \"col2\": \"number\", ... }."""
    from services.csv_parser import validate_column_roles
    return validate_column_roles(column_roles)


class TargetColumnStatsBody(BaseModel):
    target_column: str = ""


@router.post("/session/target-column-stats")
def session_target_column_stats(body: TargetColumnStatsBody):
    """Return class distribution for the given target column in the current session dataset (default or upload). Updates the side panel when user changes target."""
    if not (body.target_column and body.target_column.strip()):
        return {}
    stats = get_target_column_stats(body.target_column.strip())
    return stats or {}
