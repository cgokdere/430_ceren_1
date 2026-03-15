"""
Step 4 — Train model on prepared data from pipeline (Step 3).
Uses session CSV + column_roles + last prepare params; runs pipeline to get
X_train, y_train, X_test, y_test; trains selected model; returns real metrics.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Any
import sys
from pathlib import Path
import numpy as np

_root = Path(__file__).resolve().parent.parent.parent
if str(_root) not in sys.path:
    sys.path.insert(0, str(_root))

router = APIRouter(prefix="/api", tags=["model"])


class TrainRequest(BaseModel):
    model: str  # knn | svm | dt | rf | lr | nb
    params: Optional[dict[str, Any]] = None  # k, C, kernel, gamma, max_depth, min_samples_leaf, n_estimators, lrC, nbAlpha


def _build_classifier(model_id: str, params: dict) -> Any:
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.svm import SVC
    from sklearn.tree import DecisionTreeClassifier
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LogisticRegression
    from sklearn.naive_bayes import GaussianNB

    p = params or {}
    if model_id == "knn":
        return KNeighborsClassifier(n_neighbors=int(p.get("k", 5)))
    if model_id == "svm":
        kernel = (p.get("kernel") or "rbf").lower()
        if kernel == "linear":
            kernel = "linear"
        elif kernel == "polynomial":
            kernel = "poly"
        else:
            kernel = "rbf"
        return SVC(
            C=float(p.get("C", 1)),
            kernel=kernel,
            gamma=float(p.get("gamma", 0.1)),
            random_state=42,
            probability=True,
        )
    if model_id == "dt":
        return DecisionTreeClassifier(
            max_depth=int(p.get("max_depth", 5)),
            min_samples_leaf=int(p.get("min_samples_leaf", 2)),
            random_state=42,
        )
    if model_id == "rf":
        return RandomForestClassifier(
            n_estimators=int(p.get("n_estimators", 100)),
            random_state=42,
        )
    if model_id == "lr":
        return LogisticRegression(
            C=float(p.get("lrC", 1)),
            random_state=42,
            max_iter=1000,
        )
    if model_id == "nb":
        alpha = float(p.get("nbAlpha", 1))
        var_smoothing = max(1e-9, 1.0 / (1 + alpha))
        return GaussianNB(var_smoothing=var_smoothing)
    raise ValueError(f"Unknown model: {model_id}")


def _metrics(y_true: np.ndarray, y_pred: np.ndarray, y_proba: Optional[np.ndarray] = None) -> dict:
    from sklearn.metrics import accuracy_score, confusion_matrix, roc_auc_score

    acc = float(accuracy_score(y_true, y_pred)) * 100
    classes = np.unique(y_true)
    if len(classes) != 2:
        return {"accuracy": round(acc, 1), "sensitivity": 0.0, "specificity": 0.0, "auc": 0.0}
    cm = confusion_matrix(y_true, y_pred, labels=classes)
    if cm.shape != (2, 2):
        return {"accuracy": round(acc, 1), "sensitivity": 0.0, "specificity": 0.0, "auc": 0.0}
    tn, fp, fn, tp = cm.ravel()
    sens = (tp / (tp + fn)) * 100 if (tp + fn) > 0 else 0.0
    spec = (tn / (tn + fp)) * 100 if (tn + fp) > 0 else 0.0
    auc_val = 0.0
    if y_proba is not None:
        try:
            auc_val = float(roc_auc_score(y_true, y_proba[:, 1]))
        except Exception:
            pass
    return {"accuracy": round(acc, 1), "sensitivity": round(sens, 1), "specificity": round(spec, 1), "auc": round(auc_val, 2)}


@router.post("/model/train")
def train_model(req: TrainRequest):
    from services.session_store import get_csv_content, get_column_roles, get_schema_ok, get_prepared_params
    from ml.preprocess import run_preparation_pipeline_with_data

    if not get_schema_ok():
        raise HTTPException(
            status_code=403,
            detail="Complete Step 2: upload CSV and save column mapping. Then run Step 3 Apply.",
        )
    csv_content = get_csv_content()
    column_roles = get_column_roles()
    if not csv_content or not column_roles:
        raise HTTPException(status_code=403, detail="No dataset in session. Run Step 2 and Step 3 first.")
    prep = get_prepared_params() or {}
    train_ratio = prep.get("train_ratio", 0.8)
    missing_strategy = prep.get("missing_strategy", "median")
    normalisation = prep.get("normalisation", "zscore")
    smote = prep.get("smote", True)

    try:
        stats, X_train, y_train, X_test, y_test = run_preparation_pipeline_with_data(
            csv_content,
            column_roles,
            train_ratio=train_ratio,
            missing_strategy=missing_strategy,
            normalisation=normalisation,
            smote=smote,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    # Ensure integer labels for sklearn
    y_train = np.asarray(y_train).ravel().astype(int)
    y_test = np.asarray(y_test).ravel().astype(int)
    if len(np.unique(y_train)) < 2:
        raise HTTPException(status_code=400, detail="Training set has only one class. Check target column and SMOTE.")

    clf = _build_classifier(req.model, req.params or {})
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)
    y_proba = None
    if hasattr(clf, "predict_proba"):
        try:
            y_proba = clf.predict_proba(X_test)
        except Exception:
            pass
    metrics = _metrics(y_test, y_pred, y_proba)
    return {"model": req.model, "metrics": metrics, "success": True}
