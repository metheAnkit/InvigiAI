"""
Ultralytics YOLO Fine-Tuning Pipeline for Exam Proctoring.
Fine-tunes YOLOv8n / YOLOv11n on proctoring-specific objects:
  - cell phone (various angles, screens, hand-held)
  - unauthorized reading material (cheat slips, notes, open books)
  - earphones / earbuds / headphones
  - smartwatches
  - secondary person / candidate

Usage:
  1. Prepare or download your dataset in YOLO format (images/train, labels/train, etc.)
     e.g., from Roboflow: "https://universe.roboflow.com/search?q=exam+cheating"
  2. Run:
     python train_yolo_proctoring.py --data dataset.yaml --epochs 50 --batch 16
"""
from __future__ import annotations

import argparse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
BASE_MODEL_PATH = MODELS_DIR / "yolo11n.pt"


def train_yolo(
    data_yaml: str,
    epochs: int = 50,
    batch: int = 16,
    imgsz: int = 640,
    device: str = "cpu",
    output_name: str = "yolo_proctoring",
):
    from ultralytics import YOLO

    if not BASE_MODEL_PATH.exists():
        print(f"Base model not found at {BASE_MODEL_PATH}, downloading base weights...")
        model = YOLO("yolo11n.pt")
    else:
        print(f"Loading base weights from: {BASE_MODEL_PATH}")
        model = YOLO(str(BASE_MODEL_PATH))

    print("=" * 60)
    print("Starting YOLO Fine-Tuning for Exam Proctoring...")
    print(f"  Dataset config : {data_yaml}")
    print(f"  Target epochs  : {epochs}")
    print(f"  Batch size     : {batch}")
    print(f"  Image size     : {imgsz}")
    print(f"  Inference device: {device}")
    print("=" * 60)

    results = model.train(
        data=data_yaml,
        epochs=epochs,
        batch=batch,
        imgsz=imgsz,
        device=device,
        name=output_name,
        patience=15,
        save=True,
    )

    best_weights = Path(results.save_dir) / "weights" / "best.pt"
    print(f"\nTraining Complete! Best model saved to: {best_weights}")

    target_destination = MODELS_DIR / "yolo11n.pt"
    print(f"To use this model in InvigiAI, copy best.pt to: {target_destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fine-tune YOLO for Exam Proctoring")
    parser.add_argument("--data", type=str, default="exam_dataset.yaml", help="Path to dataset YAML file")
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    parser.add_argument("--imgsz", type=int, default=640, help="Image resolution")
    parser.add_argument("--device", type=str, default="cpu", help="Device to train on ('cpu' or '0' for CUDA GPU)")
    args = parser.parse_args()

    train_yolo(
        data_yaml=args.data,
        epochs=args.epochs,
        batch=args.batch,
        imgsz=args.imgsz,
        device=args.device,
    )
