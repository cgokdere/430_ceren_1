"""
Sprint 2 — Data Preparation (Step 3)
TASK-12 Missing Values, TASK-13 Normalisation, TASK-14 Class Imbalance (SMOTE)
TASK-16 Before/After Normalisation, TASK-17 Class Balance stats
"""
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.model_selection import train_test_split

try:
    from imblearn.over_sampling import SMOTE
    HAS_SMOTE = True
except ImportError:
    HAS_SMOTE = False


def train_test_split_data(
    df: pd.DataFrame,
    target_col: str,
    test_size: float = 0.2,
    random_state: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """TASK-11 — Training/Test split. test_size = 1 - train_ratio (e.g. 0.2 = 80% train)."""
    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not in dataframe")
    X = df.drop(columns=[target_col])
    y = df[target_col]
    return train_test_split(X, y, test_size=test_size, random_state=random_state)


def impute_missing(
    X: pd.DataFrame,
    strategy: str = "median",
) -> tuple[pd.DataFrame, dict]:
    """TASK-12 — Missing values handling. strategy: median | most_frequent | drop."""
    if strategy == "drop":
        X = X.dropna()
        return X, {"dropped_rows": "yes"}
    imp = SimpleImputer(strategy="median" if strategy == "median" else "most_frequent")
    X_imp = pd.DataFrame(imp.fit_transform(X), columns=X.columns, index=X.index)
    return X_imp, {"strategy": strategy}


def normalize(
    X: pd.DataFrame,
    method: str = "zscore",
) -> tuple[pd.DataFrame, dict]:
    """TASK-13 — Normalisation. method: zscore | minmax | none."""
    if method == "none":
        return X, {"method": "none"}
    if method == "minmax":
        scaler = MinMaxScaler()
    else:
        scaler = StandardScaler()
    X_num = X.select_dtypes(include=[np.number])
    if X_num.empty:
        return X, {"method": "none", "reason": "no numeric columns"}
    X_scaled = X.copy()
    X_scaled[X_num.columns] = scaler.fit_transform(X_num)
    return X_scaled, {"method": method}


def apply_smote(
    X: np.ndarray,
    y: np.ndarray,
    k_neighbors: int = 5,
) -> tuple[np.ndarray, np.ndarray]:
    """TASK-14 — Class imbalance handling with SMOTE."""
    if not HAS_SMOTE:
        return X, y
    smote = SMOTE(k_neighbors=min(k_neighbors, min(np.bincount(y.astype(int))) - 1), random_state=42)
    X_res, y_res = smote.fit_resample(X, y)
    return X_res, y_res


def class_balance_stats(y: pd.Series) -> dict:
    """TASK-17 — Class balance counts and percentages."""
    counts = y.value_counts()
    total = len(y)
    return {
        "counts": counts.to_dict(),
        "pct": (counts / total * 100).round(1).to_dict(),
        "total": total,
    }


def before_after_normalisation_stats(series: pd.Series) -> dict:
    """TASK-16 — Before/after normalisation min/mean/max."""
    return {
        "before": {"min": float(series.min()), "mean": float(series.mean()), "max": float(series.max())},
        "after_minmax": {"min": 0.0, "mean": float((series - series.min()) / (series.max() - series.min() + 1e-9).mean()), "max": 1.0},
    }


def run_preparation_pipeline(
    csv_content: bytes,
    column_roles: dict[str, str],
    train_ratio: float = 0.8,
    missing_strategy: str = "median",
    normalisation: str = "zscore",
    smote: bool = True,
    return_data: bool = False,
):
    """
    Data preparation pipeline — exact order (must match spec):

    1. Dataset loaded (CSV parsed)
    2. Column mapping applied (target + numeric features selected)
    3. Missing values handled (impute)
    4. Normalisation applied (all feature columns)
    5. Train/test split
    6. SMOTE on training data only (test set unchanged)

    Returns stats for charts; use run_preparation_pipeline_with_data() to get
    prepared X_train, y_train, X_test, y_test for Step 4 model training.
    """
    import io
    df = pd.read_csv(io.BytesIO(csv_content))
    df = df.replace(r"^\s*$", np.nan, regex=True)

    target_col = None
    feature_cols = []
    for col, role in (column_roles or {}).items():
        if col not in df.columns:
            continue
        r = (role or "").strip().lower()
        if r == "target":
            target_col = col
        elif r in ("number", "category"):
            if pd.api.types.is_numeric_dtype(df[col]):
                feature_cols.append(col)

    if not target_col or target_col not in df.columns:
        raise ValueError("Exactly one target column must be selected and exist in the dataset.")
    if not feature_cols:
        raise ValueError("At least one numeric feature column is required.")

    use_cols = [target_col] + feature_cols
    df = df[use_cols].copy()

    y_full = df[target_col]
    X = df[feature_cols].copy()
    missing_map = {"mode": "most_frequent", "remove": "drop"}
    strat = missing_strategy if missing_strategy in ("median", "most_frequent", "drop") else "median"
    X_imp, _ = impute_missing(X, strategy=missing_map.get(strat, strat))
    df_imp = X_imp.copy()
    df_imp[target_col] = df[target_col].values

    # Normalisation: applied to ALL feature columns. Before/after stats from full feature value distribution.
    norm_method = normalisation if normalisation in ("zscore", "minmax", "none") else "zscore"
    all_before = X_imp[feature_cols].values
    norm_before = {
        "min": float(np.nanmin(all_before)),
        "mean": float(np.nanmean(all_before)),
        "max": float(np.nanmax(all_before)),
    }

    X_norm, norm_info = normalize(X_imp, method=norm_method)
    if norm_info.get("method") == "none":
        norm_after = norm_before.copy()
    else:
        all_after = X_norm[feature_cols].values
        norm_after = {
            "min": float(np.nanmin(all_after)),
            "mean": float(np.nanmean(all_after)),
            "max": float(np.nanmax(all_after)),
        }

    test_size = 1.0 - train_ratio
    X_train, X_test, y_train, y_test = train_test_split(
        X_norm, df_imp[target_col], test_size=test_size, random_state=42
    )
    train_count = len(y_train)
    test_count = len(y_test)

    # Class balance BEFORE: training set only (imbalance detected here)
    class_balance_before = class_balance_stats(y_train)

    # SMOTE only on training set; test set unchanged
    X_train_final = X_train.values
    y_train_final = np.asarray(y_train).ravel()
    class_balance_after_smote = class_balance_before
    if smote and HAS_SMOTE:
        try:
            y_train_int = np.asarray(y_train).ravel()
            if y_train_int.dtype.kind in ("f", "i"):
                y_train_int = y_train_int.astype(int)
            else:
                y_train_int = pd.Series(y_train).astype("category").cat.codes.values
            counts = np.bincount(y_train_int)
            if len(counts) >= 2 and counts.min() >= 2:
                k = max(1, min(5, int(counts.min()) - 1))
                X_train_final, y_train_final = apply_smote(X_train.values, y_train_int, k_neighbors=k)
                class_balance_after_smote = class_balance_stats(pd.Series(y_train_final))
        except Exception:
            pass

    stats = {
        "train_count": train_count,
        "test_count": test_count,
        "class_balance_before": class_balance_before,
        "class_balance_after_smote": class_balance_after_smote,
        "normalisation_before": norm_before,
        "normalisation_after": norm_after,
        "normalisation_method": norm_info.get("method", norm_method),
        "success": True,
    }
    if return_data:
        return stats, X_train_final, y_train_final, X_test.values, np.asarray(y_test).ravel()
    return stats


def run_preparation_pipeline_with_data(
    csv_content: bytes,
    column_roles: dict[str, str],
    train_ratio: float = 0.8,
    missing_strategy: str = "median",
    normalisation: str = "zscore",
    smote: bool = True,
) -> tuple[dict, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Same pipeline as run_preparation_pipeline; returns (stats, X_train, y_train, X_test, y_test).
    Use this for Step 4 model training: train on (X_train, y_train), evaluate on (X_test, y_test).
    """
    return run_preparation_pipeline(
        csv_content, column_roles, train_ratio, missing_strategy, normalisation, smote, return_data=True
    )
