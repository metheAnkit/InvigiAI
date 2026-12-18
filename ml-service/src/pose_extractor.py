"""
Human Pose Estimation module using MediaPipe PoseLandmarker.
Includes:
  1. Temporal Landmark Smoothing via One-Euro Filter (eliminates camera jitter).
  2. 3D Perspective-n-Point (PnP) Head Pose Estimation (Yaw, Pitch, Roll in degrees).
  3. 33 body keypoints, skeleton connections, and visibility tracking.
"""
from __future__ import annotations

import math
import time
from pathlib import Path
import cv2
import numpy as np
import mediapipe as mp

# Paths
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
POSE_MODEL_PATH = MODELS_DIR / "pose_landmarker_heavy.task"

# MediaPipe Pose Landmarks
PL = mp.tasks.vision.PoseLandmark

# Key joints used in InvigiAI monitoring
KEY_JOINTS = {
    "NOSE": PL.NOSE.value,
    "LEFT_EYE": PL.LEFT_EYE.value,
    "RIGHT_EYE": PL.RIGHT_EYE.value,
    "LEFT_EAR": PL.LEFT_EAR.value,
    "RIGHT_EAR": PL.RIGHT_EAR.value,
    "LEFT_SHOULDER": PL.LEFT_SHOULDER.value,
    "RIGHT_SHOULDER": PL.RIGHT_SHOULDER.value,
    "LEFT_ELBOW": PL.LEFT_ELBOW.value,
    "RIGHT_ELBOW": PL.RIGHT_ELBOW.value,
    "LEFT_WRIST": PL.LEFT_WRIST.value,
    "RIGHT_WRIST": PL.RIGHT_WRIST.value,
}

# Skeleton connection pairs for drawing
SKELETON_CONNECTIONS = [
    (PL.LEFT_SHOULDER.value, PL.RIGHT_SHOULDER.value),
    (PL.LEFT_SHOULDER.value, PL.LEFT_ELBOW.value),
    (PL.LEFT_ELBOW.value, PL.LEFT_WRIST.value),
    (PL.RIGHT_SHOULDER.value, PL.RIGHT_ELBOW.value),
    (PL.RIGHT_ELBOW.value, PL.RIGHT_WRIST.value),
    (PL.NOSE.value, PL.LEFT_EYE.value),
    (PL.NOSE.value, PL.RIGHT_EYE.value),
    (PL.LEFT_EYE.value, PL.LEFT_EAR.value),
    (PL.RIGHT_EYE.value, PL.RIGHT_EAR.value),
    (PL.LEFT_SHOULDER.value, PL.LEFT_HIP.value),
    (PL.RIGHT_SHOULDER.value, PL.RIGHT_HIP.value),
    (PL.LEFT_HIP.value, PL.RIGHT_HIP.value),
]

_landmarker = None


# ---------------------------------------------------------------------------
# One-Euro Filter for Landmark Coordinate Smoothing
# ---------------------------------------------------------------------------
class LowPassFilter:
    def __init__(self, alpha: float):
        self.alpha = alpha
        self.hat_x_prev = None

    def filter(self, x: float) -> float:
        if self.hat_x_prev is None:
            self.hat_x_prev = x
            return x
        hat_x = self.alpha * x + (1.0 - self.alpha) * self.hat_x_prev
        self.hat_x_prev = hat_x
        return hat_x


class OneEuroFilter:
    """
    Adaptive 1-Euro filter for temporal landmark stabilization.
    Effectively removes jitter at low speeds without adding lag at high speeds.
    """
    def __init__(self, min_cutoff: float = 1.0, beta: float = 0.007, d_cutoff: float = 1.0):
        self.min_cutoff = min_cutoff
        self.beta = beta
        self.d_cutoff = d_cutoff
        self.x_filter = None
        self.dx_filter = None
        self.last_time = None
        self.prev_x = None

    def _alpha(self, cutoff: float, dt: float) -> float:
        tau = 1.0 / (2.0 * math.pi * cutoff)
        return 1.0 / (1.0 + tau / dt)

    def filter(self, x: float, timestamp: float = None) -> float:
        if timestamp is None:
            timestamp = time.time()

        if self.last_time is None:
            self.last_time = timestamp
            self.prev_x = x
            self.x_filter = LowPassFilter(1.0)
            self.dx_filter = LowPassFilter(1.0)
            return x

        dt = max(timestamp - self.last_time, 1e-4)
        self.last_time = timestamp

        # Estimate derivative
        dx = (x - self.prev_x) / dt
        self.prev_x = x

        edx = self.dx_filter.filter(dx)
        cutoff = self.min_cutoff + self.beta * abs(edx)
        self.x_filter.alpha = self._alpha(cutoff, dt)
        return self.x_filter.filter(x)


# In-memory temporal filters per stream: stream_id -> dict of landmark_idx -> (fx, fy, fz)
_stream_filters: dict[str, dict[int, tuple[OneEuroFilter, OneEuroFilter, OneEuroFilter]]] = {}


def get_landmarker():
    global _landmarker
    if _landmarker is None:
        if not POSE_MODEL_PATH.exists():
            raise FileNotFoundError(f"Pose model not found at {POSE_MODEL_PATH}")

        vision = mp.tasks.vision
        options = vision.PoseLandmarkerOptions(
            base_options=mp.tasks.BaseOptions(model_asset_path=str(POSE_MODEL_PATH)),
            running_mode=vision.RunningMode.IMAGE,
            num_poses=1,
            min_pose_detection_confidence=0.35,
            min_pose_presence_confidence=0.35,
        )
        _landmarker = vision.PoseLandmarker.create_from_options(options)
    return _landmarker


def preprocess_frame(frame: np.ndarray) -> np.ndarray:
    """Enhance contrast for low light/noisy webcam video."""
    lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l = clahe.apply(l)
    return cv2.cvtColor(cv2.merge((l, a, b)), cv2.COLOR_LAB2BGR)


def estimate_head_pose_3d(landmarks_list: list[dict], w: int, h: int) -> dict:
    """
    3D Perspective-n-Point (PnP) Head Pose Estimation.
    Calculates accurate Euler angles: Yaw (turning), Pitch (looking up/down), Roll (tilting).
    """
    if len(landmarks_list) < 9:
        return {"yaw": 0.0, "pitch": 0.0, "status": "forward", "yaw_deg": 0.0, "pitch_deg": 0.0, "roll_deg": 0.0}

    # 3D generic anthropometric facial points (in millimeters)
    model_pts = np.array([
        [0.0, 0.0, 0.0],          # NOSE
        [-65.0, 50.0, -40.0],     # LEFT_EYE
        [65.0, 50.0, -40.0],      # RIGHT_EYE
        [-110.0, 10.0, -110.0],   # LEFT_EAR
        [110.0, 10.0, -110.0],    # RIGHT_EAR
    ], dtype=np.float64)

    img_pts = np.array([
        [landmarks_list[0]["px"], landmarks_list[0]["py"]],  # NOSE
        [landmarks_list[2]["px"], landmarks_list[2]["py"]],  # LEFT_EYE
        [landmarks_list[5]["px"], landmarks_list[5]["py"]],  # RIGHT_EYE
        [landmarks_list[7]["px"], landmarks_list[7]["py"]],  # LEFT_EAR
        [landmarks_list[8]["px"], landmarks_list[8]["py"]],  # RIGHT_EAR
    ], dtype=np.float64)

    focal_length = w
    cam_matrix = np.array([
        [focal_length, 0, w / 2],
        [0, focal_length, h / 2],
        [0, 0, 1]
    ], dtype=np.float64)
    dist_coeffs = np.zeros((4, 1))

    yaw_deg, pitch_deg, roll_deg = 0.0, 0.0, 0.0
    try:
        success, rvec, tvec = cv2.solvePnP(model_pts, img_pts, cam_matrix, dist_coeffs, flags=cv2.SOLVEPNP_EPNP)
        if success:
            rmat, _ = cv2.Rodrigues(rvec)
            angles, _, _, _, _, _ = cv2.RQDecomp3x3(rmat)
            pitch_deg = float(angles[0])
            yaw_deg = float(angles[1])
            roll_deg = float(angles[2])
    except Exception:
        pass

    # Normalized relative metrics for rule compatibility
    nose = landmarks_list[0]
    left_sh = landmarks_list[KEY_JOINTS["LEFT_SHOULDER"]] if KEY_JOINTS["LEFT_SHOULDER"] < len(landmarks_list) else None
    right_sh = landmarks_list[KEY_JOINTS["RIGHT_SHOULDER"]] if KEY_JOINTS["RIGHT_SHOULDER"] < len(landmarks_list) else None

    yaw = 0.0
    pitch = 0.0
    head_status = "forward"

    if nose and left_sh and right_sh:
        sh_mid_x = (left_sh["x"] + right_sh["x"]) / 2.0
        sh_dist = abs(left_sh["x"] - right_sh["x"]) + 1e-6
        yaw = (nose["x"] - sh_mid_x) / sh_dist

        sh_mid_y = (left_sh["y"] + right_sh["y"]) / 2.0
        pitch = (nose["y"] - sh_mid_y) / sh_dist

        # Precise multi-signal classification
        if yaw > 0.28 or yaw_deg > 24.0:
            head_status = "looking_left"
        elif yaw < -0.28 or yaw_deg < -24.0:
            head_status = "looking_right"
        elif pitch > 0.12 or pitch_deg < -18.0:
            head_status = "looking_down"

    return {
        "yaw": round(float(yaw), 4),
        "pitch": round(float(pitch), 4),
        "status": head_status,
        "yaw_deg": round(yaw_deg, 1),
        "pitch_deg": round(pitch_deg, 1),
        "roll_deg": round(roll_deg, 1),
    }


def extract_pose(frame: np.ndarray, stream_id: str = "default") -> dict:
    """
    Extract human pose landmarks with One-Euro temporal smoothing and 3D PnP head pose.
    """
    h, w = frame.shape[:2]
    processed = preprocess_frame(frame)
    rgb = cv2.cvtColor(processed, cv2.COLOR_BGR2RGB)

    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
    landmarker = get_landmarker()
    result = landmarker.detect(mp_image)

    if not result.pose_landmarks or len(result.pose_landmarks) == 0:
        return {
            "detected": False,
            "landmarks": [],
            "key_points": {},
            "skeleton": [],
            "head_orientation": {"yaw": 0.0, "pitch": 0.0, "status": "no_person", "yaw_deg": 0.0, "pitch_deg": 0.0, "roll_deg": 0.0},
        }

    raw_landmarks = result.pose_landmarks[0]
    now_ts = time.time()

    # Initialize stream filters
    if stream_id not in _stream_filters:
        _stream_filters[stream_id] = {}
    filters = _stream_filters[stream_id]

    landmarks_list = []
    for idx, lm in enumerate(raw_landmarks):
        rx = float(lm.x)
        ry = float(lm.y)
        rz = float(lm.z) if hasattr(lm, "z") else 0.0
        vis = float(lm.visibility) if hasattr(lm, "visibility") else 1.0

        if idx not in filters:
            filters[idx] = (OneEuroFilter(min_cutoff=1.0, beta=0.007),
                            OneEuroFilter(min_cutoff=1.0, beta=0.007),
                            OneEuroFilter(min_cutoff=1.0, beta=0.007))

        fx, fy, fz = filters[idx]
        sx = fx.filter(rx, now_ts)
        sy = fy.filter(ry, now_ts)
        sz = fz.filter(rz, now_ts)

        landmarks_list.append({
            "x": float(np.clip(sx, 0.0, 1.0)),
            "y": float(np.clip(sy, 0.0, 1.0)),
            "z": float(sz),
            "visibility": vis,
            "px": int(np.clip(sx * w, 0, w - 1)),
            "py": int(np.clip(sy * h, 0, h - 1)),
        })

    # Named keypoints
    key_points = {}
    for name, idx in KEY_JOINTS.items():
        if idx < len(landmarks_list):
            key_points[name] = landmarks_list[idx]

    # Skeleton lines for drawing in frontend canvas
    skeleton_lines = []
    for start_idx, end_idx in SKELETON_CONNECTIONS:
        if start_idx < len(landmarks_list) and end_idx < len(landmarks_list):
            p1 = landmarks_list[start_idx]
            p2 = landmarks_list[end_idx]
            if p1["visibility"] > 0.2 and p2["visibility"] > 0.2:
                skeleton_lines.append({
                    "from": {"x": p1["x"], "y": p1["y"], "px": p1["px"], "py": p1["py"]},
                    "to": {"x": p2["x"], "y": p2["y"], "px": p2["px"], "py": p2["py"]},
                })

    # 3D PnP Head Orientation
    head_pose = estimate_head_pose_3d(landmarks_list, w, h)

    return {
        "detected": True,
        "landmarks": landmarks_list,
        "key_points": key_points,
        "skeleton": skeleton_lines,
        "head_orientation": head_pose,
    }
