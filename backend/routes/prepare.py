"""
TASK-15 Apply Preparation, TASK-16 Before/After Normalisation, TASK-17 Class Balance
SMOTE on real data: session CSV + column mapping → pipeline → real class distribution.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import sys
from pathlib import Path

# Allow importing ml package from sibling folder
_root = Path(__file__).resolve().parent.parent.parent
if str(_root) not in sys.path:
    sys.path.insert(0, str(_root))

router = APIRouter(prefix="/api", tags=["prepare"])


class PrepareRequest(BaseModel):
    train_ratio: float = 0.8  # 80% train
    missing_strategy: str = "median"  # median | most_frequent | drop
    normalisation: str = "zscore"  # zscore | minmax | none
    smote: bool = True
    target_col: Optional[str] = None


@router.post("/prepare/stats")
def prepare_stats(req: PrepareRequest):
    """
    Step 3 uses only the dataset uploaded in Step 2. No demo/random data.
    Flow: CSV upload → parse → Column Mapper (target + features) → Step 3 applies
    train/test split, missing handling, normalisation, SMOTE on that dataset.
    """
    from services.session_store import get_csv_content, get_column_roles, get_schema_ok, set_prepared_params

    if not get_schema_ok():
        raise HTTPException(
            status_code=403,
            detail="Complete Step 2: upload a CSV, open Column Mapper, assign 1 target and at least 1 feature, then Save Mapping.",
        )
    csv_content = get_csv_content()
    column_roles = get_column_roles()
    if not csv_content or not column_roles:
        raise HTTPException(
            status_code=403,
            detail="No dataset in session. In Step 2, upload your CSV and save the column mapping. The same dataset is used for all preparation steps.",
        )
    try:
        from ml.preprocess import run_preparation_pipeline
        res = run_preparation_pipeline(
            csv_content,
            column_roles,
            train_ratio=req.train_ratio,
            missing_strategy=req.missing_strategy,
            normalisation=req.normalisation,
            smote=req.smote,
        )
        res["train_ratio"] = req.train_ratio
        res["test_ratio"] = round(1 - req.train_ratio, 2)
        set_prepared_params({
            "train_ratio": req.train_ratio,
            "missing_strategy": req.missing_strategy,
            "normalisation": req.normalisation,
            "smote": req.smote,
        })
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
