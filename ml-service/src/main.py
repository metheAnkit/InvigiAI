import os
import sys
import tempfile
from pathlib import Path

# Set cache directories to prevent Matplotlib and TF warnings
os.environ.setdefault("MPLCONFIGDIR", tempfile.gettempdir())
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
os.environ.setdefault("YOLO_CONFIG_DIR", tempfile.gettempdir())

# Prevent tensorflow doc-tools conflict with mediapipe
sys.modules.setdefault("tensorflow", None)
sys.modules.setdefault("tensorflow.tools", None)
sys.modules.setdefault("tensorflow.tools.docs", None)

# Ensure src/ directory is on sys.path
SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from live_monitor import router as live_router

app = FastAPI(title="InvigiAI ML Service", version="2.0.0")

# Enable CORS for frontend and backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "InvigiAI ML Service",
        "models": {
            "pose": "MediaPipe PoseLandmarker",
            "micro_motion": "Differential Velocity Engine",
            "anomaly": "Isolation Forest (StandardScaler)",
        },
    }


app.include_router(live_router)
