"""
ML Image Demo - backend API (M1: real YOLOv8 detector)

Runs a YOLOv8 model (the same family the vehicle-detection system uses) and
returns detected vehicles as bounding boxes in NORMALIZED (0..1) coordinates,
ready for the frontend to draw. The frontend is unchanged from M0 - it just
keys off the `mock` flag, which is now false.

Run (from the backend/ folder):
    .venv\\Scripts\\python -m uvicorn main:app --reload --port 8000

Env overrides:
    MODEL_PATH   weights to load (default yolov8m.pt; yolov8n.pt is faster)
    CONF         confidence threshold (default 0.35)
"""
import io
import os

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from ultralytics import YOLO

MODEL_PATH = os.environ.get("MODEL_PATH", "yolov8m.pt")
CONF = float(os.environ.get("CONF", "0.35"))

# Comma-separated CORS origins; "*" (default) allows any. In production you can
# set ALLOWED_ORIGINS to your frontend URL (e.g. the Vercel domain).
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "*").split(",")]

# COCO classes we treat as "vehicles" for this demo.
VEHICLE_CLASSES = {"bicycle", "car", "motorcycle", "bus", "truck"}

app = FastAPI(title="ML Image Demo API", version="0.3.0-M3")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the model once at import so the first request isn't slow.
model = YOLO(MODEL_PATH)


@app.get("/health")
def health():
    return {"status": "ok", "mode": "M1-yolo", "model": MODEL_PATH}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file.")

    raw = await file.read()
    try:
        img = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read that image.")

    width, height = img.size
    result = model.predict(img, conf=CONF, verbose=False)[0]
    names = result.names  # class-id -> label

    detections = []
    for box in result.boxes:
        label = names[int(box.cls)]
        if label not in VEHICLE_CLASSES:
            continue
        x1, y1, x2, y2 = (float(v) for v in box.xyxy[0])
        detections.append({
            "label": label,
            "confidence": round(float(box.conf), 3),
            "x": round(x1 / width, 4),
            "y": round(y1 / height, 4),
            "w": round((x2 - x1) / width, 4),
            "h": round((y2 - y1) / height, 4),
        })

    return {
        "mock": False,
        "model": MODEL_PATH,
        "filename": file.filename,
        "detections": detections,
    }
