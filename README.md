# ML Image Demo

Upload an image in the browser -> it's sent to a Python model -> the detected
bounding boxes are drawn back on the image.

A portfolio piece: a React front-end talking to my own object-detection model
(YOLO / OpenVINO).

![ML Image Demo — YOLOv8 detecting vehicles in a traffic scene](docs/demo.gif)

## Status: M3 - deployed

| Milestone | Goal | State |
|-----------|------|-------|
| M0 | Prove the browser <-> Python round-trip with **fake** boxes | done |
| M1 | Swap the mock for the **real YOLOv8** model | done |
| M2 | Polish: drag-drop, loading spinner, per-class box colours | done |
| **M3** | Deploy the frontend to Vercel + demo GIF | done |

## Architecture

```
Browser (React)  --POST image-->  FastAPI /detect  -->  YOLOv8 (Ultralytics)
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
(or choose your own image), then **Detect** — the YOLOv8 model runs on the
backend and the detected vehicles are drawn on the image.

> Both servers must run at once: the backend on :8000, the frontend on :5173.
> The frontend calls the backend at `VITE_API_BASE` (default `http://localhost:8000`;
> see `src/App.jsx`).

## Deploy

The React frontend deploys free to **Vercel**. The detection backend (PyTorch +
YOLOv8) needs a server with ~1.5 GB of RAM, which free tiers don't really offer,
so it isn't hosted. Instead:

- **On the live site**, the bundled sample shows a **cached** detection result,
  so the demo still displays real boxes without a backend. Your own uploads need
  the backend running locally (see [Run the backend](#run-the-backend)).
- **Full experience:** clone the repo and run both servers (above).

### Frontend → Vercel
1. Sign up at https://vercel.com → **Add New… → Project** → import
   `aimanh2250-lab/ml-image-demo`.
2. Set **Root Directory** = `frontend` and **Framework Preset** = `Vite`
   (leave the build command / output dir at their defaults).
3. **Deploy**. Your live demo is the `*.vercel.app` URL Vercel gives you.

> A ready-to-deploy backend `Dockerfile` lives in [`backend/`](backend/) for any
> Docker host (Google Cloud Run, Render, a paid Hugging Face Space, …) if you
> later want the hosted demo to run custom uploads too.

## Credits

Sample image: [*Cars in traffic in Auckland, New Zealand*](https://commons.wikimedia.org/wiki/File:Cars_in_traffic_in_Auckland,_New_Zealand_-_copyright-free_photo_released_to_public_domain.jpg)
by Kiwiev — released under **CC0 1.0** (public domain); resized to 1280px for this demo.
