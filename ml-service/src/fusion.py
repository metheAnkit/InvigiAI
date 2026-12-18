"""
Multi-modal Signal Fusion Module.
Combines Human Pose Estimation, Micro-motion Dynamics, Object Detections,
Isolation Forest Anomaly Predictions, and Heuristic Rules into a unified assessment.
"""
from __future__ import annotations


def fuse_signals(
    pose_result: dict,
    motion_result: dict,
    anomaly_result: dict,
    objects: list[dict],
    rule_alerts: list[dict],
) -> dict:
    """
    Produce a unified detection response combining all signals.
    """
    alerts = list(rule_alerts)

    # Check for critical vs warning
    has_critical = any(a.get("severity") == "critical" for a in alerts)
    has_warning = any(a.get("severity") == "warning" for a in alerts)

    if has_critical:
        overall_status = "critical"
    elif has_warning:
        overall_status = "warning"
    else:
        overall_status = "normal"

    # Human-readable summary
    if not pose_result.get("detected"):
        summary = "No student detected in frame"
    elif overall_status == "critical":
        crit_titles = [a["title"] for a in alerts if a.get("severity") == "critical"]
        summary = f"CRITICAL: {', '.join(crit_titles)}"
    elif overall_status == "warning":
        warn_titles = [a["title"] for a in alerts if a.get("severity") == "warning"]
        summary = f"WARNING: {', '.join(warn_titles)}"
    else:
        summary = "Normal Exam Activity - Candidate focused"

    return {
        "status": "ok",
        "overall_status": overall_status,
        "summary": summary,
        "pose_detected": pose_result.get("detected", False),
        "pose": {
            "landmarks": pose_result.get("landmarks", []),
            "key_points": pose_result.get("key_points", {}),
            "skeleton": pose_result.get("skeleton", []),
            "head_orientation": pose_result.get("head_orientation", {}),
        },
        "micro_motion": motion_result.get("micro_motion", {}),
        "features": motion_result.get("feature_vector", {}),
        "anomaly": anomaly_result,
        "objects": objects,
        "alerts": alerts,
    }
