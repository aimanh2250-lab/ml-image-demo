# ML Image Demo

Upload an image in the browser -> it's sent to a Python model -> the detected
bounding boxes are drawn back on the image.

A portfolio piece: a React front-end talking to my own object-detection model
(YOLO / OpenVINO).

## Status: M0 - round-trip with a mock detector

| Milestone | Goal | State |
|-----------|------|-------|
| **M0** | Prove the browser <-> Python round-trip with **fake** boxes | in progress |
| M1 | Swap the mock for the real YOLO / OpenVINO model | todo |
| M2 | Polish UI (drag-drop, loading spinner, confidence labels) | todo |
| M3 | Deploy + README GIF | todo |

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

Check it: open http://localhost:8000/health -> `{"status":"ok","mode":"M0-mock"}`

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
