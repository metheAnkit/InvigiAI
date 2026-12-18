"""
Micro-motion Analysis and Feature Engineering Module.

Tracks temporal pose dynamics (micro-motion) across a sliding window,
normalizes key-joint coordinates, handles occluded/off-camera limbs with
adaptive visibility gating, and builds the 8-feature vector required
by the trained Isolation Forest anomaly detection model.
"""
from __future__ import annotations

import collections
import numpy as np

# In-memory temporal pose buffers: session_or_camera_id -> deque of pose arrays
_WINDOW_SIZE = 15
_pose_buffers: dict[str, collections.deque] = {}

# Named joints order in our 7-joint tracking vector:
# 0: NOSE, 1: LEFT_SHOULDER, 2: RIGHT_SHOULDER, 3: LEFT_ELBOW, 4: RIGHT_ELBOW, 5: LEFT_WRIST, 6: RIGHT_WRIST
JOINT_ORDER = [
    "NOSE",
    "LEFT_SHOULDER",
    "RIGHT_SHOULDER",
    "LEFT_ELBOW",
    "RIGHT_ELBOW",
    "LEFT_WRIST",
    "RIGHT_WRIST",
]

# Baseline normal desk values from training dataset
NORMAL_WRIST_FACE_DIST = 2.20
NORMAL_WRIST_SPEED = 0.02
NORMAL_ELBOW_SPEED = 0.015


def reset_buffer(stream_id: str):
    """Clear buffer for a camera or session."""
    if stream_id in _pose_buffers:
        _pose_buffers[stream_id].clear()


def normalize_window(sequence: np.ndarray) -> np.ndarray:
    """
    Normalize keypoints by shoulder midpoint and inter-shoulder distance.
    sequence shape: (num_frames, 7, 2)
    """
    left_sh = sequence[:, 1, :2]
    right_sh = sequence[:, 2, :2]
    scale = np.linalg.norm(left_sh - right_sh, axis=1, keepdims=True)
    # Clip scale to physically plausible bounds so close-up headshots don't divide by near-zero
    scale = np.clip(scale, 0.20, 2.0)
    center = (left_sh + right_sh) / 2.0

    normalized = sequence.copy()
    for j in range(sequence.shape[1]):
        normalized[:, j, 0] = (sequence[:, j, 0] - center[:, 0]) / scale[:, 0]
        normalized[:, j, 1] = (sequence[:, j, 1] - center[:, 1]) / scale[:, 0]

    return normalized


def extract_motion_and_features(pose_result: dict, stream_id: str = "default") -> dict:
    """
    Process current frame's pose, update sliding window, compute micro-motion
    metrics, and produce the 8-feature anomaly vector.

    Uses landmark visibility gating to prevent hallucinated off-screen joints
    from generating fake rapid-movement alerts.
    """
    if stream_id not in _pose_buffers:
        _pose_buffers[stream_id] = collections.deque(maxlen=_WINDOW_SIZE)

    buf = _pose_buffers[stream_id]

    if not pose_result.get("detected"):
        return {
            "ready": False,
            "micro_motion": {
                "head_speed": 0.0,
                "wrist_speed": 0.0,
                "elbow_speed": 0.0,
                "motion_level": "None (No Pose)",
                "activity_index": 0.0,
            },
            "feature_vector": {},
            "feature_array": None,
        }

    kp = pose_result.get("key_points", {})
    current_points = []
    for name in JOINT_ORDER:
        pt = kp.get(name, {"x": 0.5, "y": 0.5})
        current_points.append([pt["x"], pt["y"]])

    buf.append(current_points)
    seq = np.array(list(buf), dtype=np.float64)  # (N, 7, 2)

    # Need at least 2 frames for differential speed
    if len(seq) < 2:
        return {
            "ready": False,
            "micro_motion": {
                "head_speed": 0.0,
                "wrist_speed": 0.0,
                "elbow_speed": 0.0,
                "motion_level": "Calibrating",
                "activity_index": 0.0,
            },
            "feature_vector": {},
            "feature_array": None,
        }

    # Normalize sequence
    norm_seq = normalize_window(seq)

    # Compute speeds across sequence
    diffs = np.diff(norm_seq, axis=0)  # (N-1, 7, 2)
    raw_speeds = np.linalg.norm(diffs, axis=2)  # (N-1, 7)

    # Check joint visibility
    left_wrist_vis = kp.get("LEFT_WRIST", {}).get("visibility", 0.0)
    right_wrist_vis = kp.get("RIGHT_WRIST", {}).get("visibility", 0.0)
    left_elbow_vis = kp.get("LEFT_ELBOW", {}).get("visibility", 0.0)
    right_elbow_vis = kp.get("RIGHT_ELBOW", {}).get("visibility", 0.0)

    # Nose speed (with sensor jitter deadzone filter)
    nose_raw = float(np.mean(raw_speeds[:, 0]))
    nose_speed = 0.0 if nose_raw < 0.03 else nose_raw

    # Wrists: if off-screen (vis < 0.38), limbs are resting at desk -> use baseline resting speed
    left_wrist_speed = float(np.mean(raw_speeds[:, 5])) if left_wrist_vis >= 0.38 else NORMAL_WRIST_SPEED
    right_wrist_speed = float(np.mean(raw_speeds[:, 6])) if right_wrist_vis >= 0.38 else NORMAL_WRIST_SPEED
    left_elbow_speed = float(np.mean(raw_speeds[:, 3])) if left_elbow_vis >= 0.38 else NORMAL_ELBOW_SPEED
    right_elbow_speed = float(np.mean(raw_speeds[:, 4])) if right_elbow_vis >= 0.38 else NORMAL_ELBOW_SPEED

    avg_wrist_speed = (left_wrist_speed + right_wrist_speed) / 2.0
    avg_elbow_speed = (left_elbow_speed + right_elbow_speed) / 2.0

    # Distances between wrists and nose
    nose_xy = norm_seq[:, 0, :]
    left_wrist_xy = norm_seq[:, 5, :]
    right_wrist_xy = norm_seq[:, 6, :]

    if left_wrist_vis >= 0.38:
        left_wrist_face_dist = float(np.mean(np.linalg.norm(nose_xy - left_wrist_xy, axis=1)))
    else:
        left_wrist_face_dist = NORMAL_WRIST_FACE_DIST

    if right_wrist_vis >= 0.38:
        right_wrist_face_dist = float(np.mean(np.linalg.norm(nose_xy - right_wrist_xy, axis=1)))
    else:
        right_wrist_face_dist = NORMAL_WRIST_FACE_DIST

    min_wrist_dist = min(left_wrist_face_dist, right_wrist_face_dist)
    mean_wrist_dist = (left_wrist_face_dist + right_wrist_face_dist) / 2.0
    wrist_dist_diff = abs(left_wrist_face_dist - right_wrist_face_dist)

    # Micro-motion classification
    total_motion = avg_wrist_speed + nose_speed + avg_elbow_speed
    if total_motion < 0.05:
        motion_level = "Steady / Focused"
    elif total_motion < 0.12:
        motion_level = "Normal Writing Motion"
    elif total_motion < 0.22:
        motion_level = "Elevated Fidgeting"
    else:
        motion_level = "High / Rapid Movement"

    # 10 features exactly matching models/feature_cols.pkl:
    features = {
        "left_wrist_face_dist": left_wrist_face_dist,
        "right_wrist_face_dist": right_wrist_face_dist,
        "min_wrist_dist": min_wrist_dist,
        "mean_wrist_dist": mean_wrist_dist,
        "wrist_dist_diff": wrist_dist_diff,
        "left_wrist_mean_speed": left_wrist_speed,
        "right_wrist_mean_speed": right_wrist_speed,
        "left_elbow_mean_speed": left_elbow_speed,
        "right_elbow_mean_speed": right_elbow_speed,
        "nose_mean_speed": nose_speed,
    }

    feature_array = [
        left_wrist_face_dist,
        right_wrist_face_dist,
        min_wrist_dist,
        mean_wrist_dist,
        wrist_dist_diff,
        left_wrist_speed,
        right_wrist_speed,
        left_elbow_speed,
        right_elbow_speed,
        nose_speed,
    ]

    return {
        "ready": len(buf) >= 3,
        "micro_motion": {
            "head_speed": round(nose_speed, 4),
            "wrist_speed": round(avg_wrist_speed, 4),
            "elbow_speed": round(avg_elbow_speed, 4),
            "motion_level": motion_level,
            "activity_index": round(total_motion * 100, 1),
        },
        "feature_vector": features,
        "feature_array": feature_array,
    }
