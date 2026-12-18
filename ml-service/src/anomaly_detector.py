"""
Behavioral Anomaly Detection Module using trained Isolation Forest.
Loads anomaly_model.pkl, scaler.pkl, and feature_cols.pkl and evaluates
incoming micro-motion feature vectors.
"""
from __future__ import annotations

from pathlib import Path
import joblib
import numpy as np
import pandas as pd

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_PATH = MODELS_DIR / "anomaly_model.pkl"
SCALER_PATH = MODELS_DIR / "scaler.pkl"
COLS_PATH = MODELS_DIR / "feature_cols.pkl"

_model = None
_scaler = None
_feature_cols = None


def load_detector():
    global _model, _scaler, _feature_cols
    if _model is None:
        if not MODEL_PATH.exists() or not SCALER_PATH.exists() or not COLS_PATH.exists():
            raise FileNotFoundError("Trained model files not found in models/ directory.")

        _model = joblib.load(MODEL_PATH)
        _scaler = joblib.load(SCALER_PATH)
        _feature_cols = joblib.load(COLS_PATH)
    return _model, _scaler, _feature_cols


def predict_anomaly(feature_array: list[float] | np.ndarray) -> dict:
    """
    Evaluate feature vector through StandardScaler and Isolation Forest.

    Returns:
        dict containing:
            is_anomaly (bool): True if flagged as anomalous behavior
            anomaly_score (float): Raw negative decision function
            confidence (float): 0 - 100% anomaly confidence scale
            status (str): 'Normal Exam Activity' | 'Suspicious Anomaly'
    """
    if feature_array is None or len(feature_array) == 0:
        return {
            "is_anomaly": False,
            "anomaly_score": 0.0,
            "confidence": 0.0,
            "status": "Awaiting Calibration",
        }

    model, scaler, cols = load_detector()

    x = np.array(feature_array, dtype=np.float64).reshape(1, -1)
    df_x = pd.DataFrame(x, columns=cols)
    x_scaled = scaler.transform(df_x)

    # In scikit-learn IsolationForest:
    # predict returns 1 for inlier (normal), -1 for outlier (anomaly)
    pred = model.predict(x_scaled)[0]
    decision = float(model.decision_function(x_scaled)[0])

    # Convert decision to 0 - 100 confidence
    # Negative decision = more anomalous, positive = normal
    anomaly_probability = 1.0 / (1.0 + np.exp(decision * 12.0))
    confidence = float(np.clip(anomaly_probability * 100.0, 0.0, 99.9))

    is_anomaly = (pred == -1 and confidence >= 55.0) or (confidence >= 65.0)
    status = "Suspicious Anomaly" if is_anomaly else "Normal Exam Activity"

    return {
        "is_anomaly": bool(is_anomaly),
        "anomaly_score": round(-decision, 4),
        "confidence": round(confidence, 1),
        "status": status,
    }
