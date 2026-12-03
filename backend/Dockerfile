# Backend image for the ML Image Demo — runs on a Hugging Face Docker Space.
# The Space config (YAML header) lives in backend/README.md.
FROM python:3.11-slim

# System libraries OpenCV (pulled in by ultralytics) needs at runtime.
RUN apt-get update && apt-get install -y --no-install-recommends \
        libgl1 \
        libglib2.0-0 \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# HF Spaces run the container as UID 1000, so create a matching non-root user.
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    MODEL_PATH=yolov8m.pt \
    YOLO_CONFIG_DIR=/home/user/.config/Ultralytics \
    MPLCONFIGDIR=/home/user/.config/matplotlib \
    HF_HOME=/home/user/.cache/huggingface
WORKDIR /home/user/app

# Install CPU-only torch FIRST so ultralytics doesn't drag in ~1 GB of CUDA wheels.
# Pinned to the versions the app was tested with, like requirements.txt.
RUN pip install --no-cache-dir --upgrade pip \
 && pip install --no-cache-dir torch==2.11.0 torchvision==0.26.0 --index-url https://download.pytorch.org/whl/cpu

# App dependencies (ultralytics sees torch already present and won't replace it).
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Bake the model weights into the image at build time, so cold starts do no
# network I/O (HF's runtime disk is wiped when the Space sleeps/restarts).
RUN python -c "from ultralytics import YOLO; YOLO('yolov8m.pt')" && ls -la yolov8m.pt

# App code.
COPY --chown=user . .

EXPOSE 7860
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
