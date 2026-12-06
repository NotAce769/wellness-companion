from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
from sensors.vision_sensor import VisionSensor
from sensors.input_sensor import InputSensor
from engine.state_scorer import StateScorer

vision = VisionSensor()
inputs = InputSensor()
scorer = StateScorer()


@asynccontextmanager
async def lifespan(app: FastAPI):
    vision.start()
    inputs.start()
    yield
    vision.stop()
    inputs.stop()


app = FastAPI(title="Wellness Companion Local Engine", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "online", "message": "Python Wellness Brain is awake!"}


@app.post("/calibrate")
def trigger_calibration():
    """Starts a 60-second calibration to learn the user's normal baseline."""
    scorer.start_calibration()
    return {"status": "calibrating", "duration_seconds": 60}


@app.get("/telemetry")
def get_telemetry():
    vision_data = {
        "camera_enabled": vision.camera_enabled,
        "face_detected": vision.face_detected,
        "blinks_per_minute": vision.blinks_per_minute,
        "eye_strain_detected": vision.eye_strain_detected,
        "slouch_detected": vision.slouch_detected,
    }
    input_data = inputs.compute_metrics()
    scores = scorer.evaluate(vision_data, input_data)

    return {
        **vision_data,
        **input_data,
        **scores,
    }


@app.post("/camera/toggle")
def toggle_camera():
    new_state = not vision.camera_enabled
    vision.set_camera_enabled(new_state)
    return {"camera_enabled": new_state}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)