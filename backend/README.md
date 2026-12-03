---
title: ML Image Demo API
emoji: 🚗
colorFrom: blue
colorTo: green
sdk: docker
app_port: 7860
pinned: false
---

# ML Image Demo — backend (YOLOv8)

FastAPI service that detects vehicles in an uploaded image and returns bounding
boxes in normalized coordinates. This is the backend for the
[ML Image Demo](https://github.com/aimanh2250-lab/ml-image-demo) React app.

- `GET /health` — liveness check
- `POST /detect` (multipart `file`) — returns
  `{ "detections": [ { "label", "confidence", "x", "y", "w", "h" } ] }`

The model (YOLOv8m) is baked into the Docker image at build time and runs on CPU.
Config via env vars: `MODEL_PATH` (default `yolov8m.pt`; try `yolov8n.pt` for speed),
`CONF` (confidence threshold, default `0.35`), `ALLOWED_ORIGINS` (CORS, default `*`),
`MAX_UPLOAD_MB` (biggest image accepted, default `10`; bigger uploads get HTTP 413).
