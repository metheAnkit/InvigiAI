"""
FastAPI Live Monitor Router.
Provides real-time /detect endpoint for analyzing webcam frames with
Human Pose Estimation, Micro-motion Analysis, and Behavioral Anomaly Detection.
"""
from __future__ import annotations

import base64
import cv2
import numpy as np
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from pose_extractor import extract_pose
from feature_engineering import extract_motion_and_features, reset_buffer
from anomaly_detector import predict_anomaly
from object_detector import detect_objects
from rules import evaluate_rules
from fusion import fuse_signals

router = APIRouter()


class DetectPayload(BaseModel):
    image: str
    camera_id: str = "camera-1"
    session_id: str = "default"


class ResetPayload(BaseModel):
    stream_id: str = "default"


def decode_base64_image(image_str: str) -> np.ndarray:
    """Decode a base64 encoded image string (with or without data URI prefix)."""
    if "," in image_str:
        image_str = image_str.split(",", 1)[1]

    image_bytes = base64.b64decode(image_str)
    nparr = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if frame is None:
        raise ValueError("Could not decode image from base64 data.")

    return frame


@router.post("/detect")
async def detect(payload: DetectPayload):
    """
    Real-time frame detection endpoint.
    Performs:
      1. Human Pose Estimation (33 landmarks, skeleton, head orientation)
      2. Micro-motion Analysis (joint speeds, fidgeting, posture distances)
      3. Behavioral Anomaly Detection (Trained Isolation Forest)
      4. Object & Exam Proctoring Rule Evaluation
      5. Signal Fusion & Alert Generation
    """
    try:
        frame = decode_base64_image(payload.image)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image payload: {e}")

    stream_id = f"{payload.session_id}_{payload.camera_id}"

    # 1. Human Pose Estimation (with One-Euro temporal smoothing & 3D PnP)
    pose_result = extract_pose(frame, stream_id=stream_id)

    # 2. Micro-motion Analysis & Feature Engineering
    motion_result = extract_motion_and_features(pose_result, stream_id=stream_id)

    # 3. Behavioral Anomaly Detection (Trained Dual-Engine: Isolation Forest + Random Forest)
    anomaly_result = predict_anomaly(motion_result.get("feature_array"))

    # 4. Object Detection (YOLOv11 Multi-Scale ROI Inference)
    objects = detect_objects(frame, pose_result, stream_id=stream_id)

    # 5. Rule Evaluation (Posture, Motion, Isolation Forest, YOLO Objects)
    rule_alerts = evaluate_rules(pose_result, motion_result, anomaly_result, objects)

    # 6. Multi-modal Signal Fusion
    fused = fuse_signals(pose_result, motion_result, anomaly_result, objects, rule_alerts)
    fused["camera_id"] = payload.camera_id
    fused["session_id"] = payload.session_id

    return fused


@router.post("/reset")
def reset_stream(payload: ResetPayload):
    """Reset temporal micro-motion buffer for a camera or session."""
    reset_buffer(payload.stream_id)
    return {"ok": True, "message": f"Buffer for {payload.stream_id} reset."}
