"""
ML Image Demo - backend API (M0: mock detector)

M0 goal: prove the browser <-> Python round-trip. This endpoint accepts an
uploaded image and returns FAKE bounding boxes so the whole pipeline works
end-to-end BEFORE we plug in the real YOLO / OpenVINO model in M1.

Boxes are returned in NORMALIZED coordinates (0..1) relative to the image
width/height, so the frontend can scale them to whatever size it displays the
image at - neither side needs to know the pixel dimensions.

Run (from the backend/ folder):
    python -m venv .venv
    .venv\\Scripts\\python -m pip install -r requirements.txt
    .venv\\Scripts\\python -m uvicorn main:app --reload --port 8000
"""
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="ML Image Demo API", version="0.1.0-M0")

# Dev-only: allow any origin so the frontend (file://, :5173, :8000, ...) can
# call us during development. Tighten to specific origins before deploying.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Fake, fixed detections returned for ANY image in M0.
# In M1 we replace this whole block with real model inference.
_MOCK_DETECTIONS = [
    {"label": "car",   "confidence": 0.94, "x": 0.09, "y": 0.42, "w": 0.34, "h": 0.40},
    {"label": "car",   "confidence": 0.87, "x": 0.55, "y": 0.46, "w": 0.30, "h": 0.34},
    {"label": "truck", "confidence": 0.72, "x": 0.34, "y": 0.12, "w": 0.40, "h": 0.26},
]


@app.get("/health")
def health():
    return {"status": "ok", "mode": "M0-mock"}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file.")
    # Read (and discard) the bytes so the request behaves like the real one will.
    await file.read()
    return {
        "mock": True,
        "filename": file.filename,
        "detections": _MOCK_DETECTIONS,
    }
