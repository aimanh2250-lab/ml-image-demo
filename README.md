# ML Image Demo

Upload an image in the browser -> it's sent to a Python model -> the detected
bounding boxes are drawn back on the image.

A portfolio piece: a React front-end talking to my own object-detection model
(YOLO / OpenVINO).

## Status: M2 - polished UI

| Milestone | Goal | State |
|-----------|------|-------|
| M0 | Prove the browser <-> Python round-trip with **fake** boxes | done |
| M1 | Swap the mock for the **real YOLOv8** model | done |
| **M2** | Polish: drag-drop, loading spinner, per-class box colours | done |
| M3 | Deploy + README GIF (needs a privacy-safe sample image) | todo |

## Architecture

```
Browser (React)  --POST image-->  FastAPI /detect  -->  (M1: YOLO / OpenVINO)
      ^                                                        |
      +----------  JSON: [{label, confidence, x,y,w,h}]  <-----+
   draws boxes over the image
```

Boxes come back in **normalized coordinates** (0-1), so the frontend scales
them to whatever size it shows the image at.

## Run the backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

Check it: open http://localhost:8000/health -> `{"status":"ok","mode":"M1-yolo","model":"yolov8m.pt"}`

The backend loads **YOLOv8** (`yolov8m.pt`) at startup. Put the weights at
`backend/yolov8m.pt`, or let `ultralytics` auto-download them on first run
(~50 MB, needs internet once). Override with `MODEL_PATH` (e.g. `yolov8n.pt`
for faster CPU inference) or `CONF` (confidence threshold, default 0.35).

## Run the frontend

In a **second** terminal (leave the backend running in the first):

```powershell
cd frontend
npm install       # first time only
npm run dev
```

Open the URL it prints (default http://localhost:5173). Click **Try a sample**
(or choose your own image), then **Detect** - you should see three labelled
boxes drawn on the image. In M0 those boxes are faked by the backend.

> Both servers must run at once: the backend on :8000, the frontend on :5173.
> The frontend calls the backend at `http://localhost:8000` (see `API_BASE` in
> `src/App.jsx`).

## Credits

Sample image: [*Cars in traffic in Auckland, New Zealand*](https://commons.wikimedia.org/wiki/File:Cars_in_traffic_in_Auckland,_New_Zealand_-_copyright-free_photo_released_to_public_domain.jpg)
by Kiwiev — released under **CC0 1.0** (public domain); resized to 1280px for this demo.
