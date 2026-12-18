"""
Rule Evaluation Engine for Exam Cheating Detection.
Combines geometric posture heuristics, head orientation, hand proximity,
YOLO object detection, and model anomaly flags into actionable real-time alerts.
"""
from __future__ import annotations


def evaluate_rules(
    pose_result: dict,
    motion_result: dict,
    anomaly_result: dict,
    objects: list[dict] = None,
) -> list[dict]:
    """
    Evaluate all exam proctoring rules against the current frame analysis.

    Returns:
        list of alert objects:
            [
                {
                    "title": str,
                    "severity": "critical" | "warning",
                    "subtitle": str,
                    "confidence": float (0-100),
                    "code": str
                }
            ]
    """
    alerts = []
    objects = objects or []

    # Rule 1: Absence / Camera Tampering
    if not pose_result.get("detected"):
        alerts.append({
            "title": "Student Missing",
            "severity": "critical",
            "subtitle": "No student detected in camera view",
            "confidence": 95.0,
            "code": "STUDENT_MISSING",
        })
        return alerts

    head_orientation = pose_result.get("head_orientation", {})
    head_status = head_orientation.get("status", "forward")
    yaw = abs(head_orientation.get("yaw", 0.0))
    pitch = head_orientation.get("pitch", 0.0)

    # Rule 2: Looking Away (Left or Right)
    if head_status in ("looking_left", "looking_right") or yaw > 0.35:
        dir_text = "left" if head_orientation.get("yaw", 0.0) > 0 else "right"
        conf = min(96.0, 70.0 + yaw * 60.0)
        alerts.append({
            "title": "Looking Away",
            "severity": "warning",
            "subtitle": f"Head turned significantly to the {dir_text}",
            "confidence": round(conf, 1),
            "code": "LOOKING_AWAY",
        })

    # Rule 3: Head Down (Suspicious lap or desk reading)
    # pitch > 0.10 means nose has dropped to or below shoulder level
    elif head_status == "looking_down" or pitch > 0.10:
        alerts.append({
            "title": "Head Down",
            "severity": "warning",
            "subtitle": "Student gazing downwards away from screen",
            "confidence": 84.0,
            "code": "HEAD_DOWN",
        })

    # Rule 4: Hand Near Face / Phone to Ear / Whispering
    # Only evaluate if wrist is actually visible on camera and close to face
    features = motion_result.get("feature_vector", {})
    min_wrist = features.get("min_wrist_dist", 99.0)
    if min_wrist < 0.50:
        alerts.append({
            "title": "Hand to Face / Device",
            "severity": "critical",
            "subtitle": "Hand raised near ear/mouth area (phone or whispering check)",
            "confidence": 88.5,
            "code": "HAND_NEAR_FACE",
        })

    # Rule 5: Rapid / Furtive Movement
    micro_motion = motion_result.get("micro_motion", {})
    activity_idx = micro_motion.get("activity_index", 0.0)
    if activity_idx > 25.0:
        alerts.append({
            "title": "Rapid Movement",
            "severity": "warning",
            "subtitle": "Unusually rapid upper-body micro-motion detected",
            "confidence": 78.0,
            "code": "RAPID_MOVEMENT",
        })

    # Rule 6: Behavioral Anomaly from Trained Isolation Forest
    if anomaly_result.get("is_anomaly") and anomaly_result.get("confidence", 0) >= 65.0:
        conf = anomaly_result.get("confidence", 75.0)
        alerts.append({
            "title": "Behavioral Anomaly",
            "severity": "critical",
            "subtitle": f"Anomalous exam posture pattern (Isolation Forest: {conf}%)",
            "confidence": conf,
            "code": "BEHAVIORAL_ANOMALY",
        })

    # Rule 7: Prohibited Objects Detected via YOLO (Cell Phone, Book, Laptop)
    for obj in objects:
        if not obj.get("prohibited"):
            continue

        label = obj.get("label", "item")
        conf = obj.get("confidence", 75.0)

        if label == "cell phone":
            alerts.append({
                "title": "Phone Detected",
                "severity": "critical",
                "subtitle": f"Cell phone detected in student view ({conf}%)",
                "confidence": conf,
                "code": "PHONE_DETECTED",
            })
        elif label in ("book", "notes"):
            alerts.append({
                "title": "Book / Notes Detected",
                "severity": "critical",
                "subtitle": f"Unauthorized book or paper material detected ({conf}%)",
                "confidence": conf,
                "code": "BOOK_DETECTED",
            })
        elif label == "laptop":
            alerts.append({
                "title": "Secondary Screen Detected",
                "severity": "critical",
                "subtitle": f"Secondary laptop or display detected ({conf}%)",
                "confidence": conf,
                "code": "LAPTOP_DETECTED",
            })
        elif label == "remote":
            alerts.append({
                "title": "Electronic Device Detected",
                "severity": "warning",
                "subtitle": f"Unauthorized device detected ({conf}%)",
                "confidence": conf,
                "code": "DEVICE_DETECTED",
            })

    # Rule 8: Multiple Persons in View
    people = [o for o in objects if o.get("label") == "person" and o.get("confidence", 0) >= 40.0]
    if len(people) > 1:
        alerts.append({
            "title": "Multiple People",
            "severity": "critical",
            "subtitle": f"{len(people)} people detected in camera feed",
            "confidence": 92.0,
            "code": "MULTIPLE_PEOPLE",
        })

    return alerts
