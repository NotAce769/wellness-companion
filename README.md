# Wellness Companion

An ambient desktop wellness companion built with Electron, React, and a local Python engine. It displays a small heads-up display and a transparent screen overlay, using camera and keyboard/mouse signals to estimate wellness indicators.

## Features

- Floating HUD and transparent desktop overlay
- Local telemetry for blink rate, eye strain, posture, keyboard activity, and mouse movement
- Fatigue and stress indicators with calibration support
- Manual visual blur and breathing border controls
- Keyboard shortcuts: `Ctrl+Shift+V` toggles visual blur; `Ctrl+Shift+P` toggles the PodoMeter

## Requirements

- Windows (the npm backend script currently uses a Windows virtual environment path)
- Node.js and npm
- Python 3.10+
- A webcam for camera-based indicators

## Setup

Install the JavaScript dependencies and create the Python environment:

```powershell
npm install
python -m venv backend/venv
backend/venv/Scripts/python.exe -m pip install -r backend/requirements.txt
```

Start the backend, Vite development server, and Electron app together:

```powershell
npm start
```

The Python API runs locally at `http://127.0.0.1:8000`; Vite serves the UI at `http://localhost:5173`.

## Backend API

- `GET /health` — backend status
- `GET /telemetry` — current sensor and wellness metrics
- `POST /calibrate` — begin a 60-second baseline calibration
- `POST /camera/toggle` — toggle camera sensing

## Privacy

The app is designed to run its sensor processing locally. Camera and input sensing are handled by the Python backend on the user's machine. Review the source and dependencies before use.

## Project layout

```text
backend/    FastAPI service, sensors, and state scoring
electron/   Electron main process and preload bridge
src/        React HUD, overlay, and UI components
```
