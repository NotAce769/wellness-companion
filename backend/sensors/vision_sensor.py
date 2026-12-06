import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import time
import threading
from collections import deque
import math
import os


class VisionSensor:
    def __init__(self):
        self.running = False
        self.camera_enabled = True
        self.thread = None

        # Live telemetry metrics (read-only outputs)
        self.blinks_per_minute = 16.0
        self.slouch_detected = False
        self.eye_strain_detected = False
        self.face_detected = False

        # Internal blink tracking
        self._blink_timestamps = deque()  # Stores timestamps of blinks in the last 60s
        self._eye_closed = False
        self._baseline_eye_width = None   # Calibrated normal distance from screen

        # Locate the local face_landmarker.task file in the same folder as this script
        model_path = os.path.join(os.path.dirname(__file__), "face_landmarker.task")

        # Initialize modern MediaPipe FaceLandmarker (100% local CPU execution)
        base_options = python.BaseOptions(model_asset_path=model_path)
        options = vision.FaceLandmarkerOptions(
            base_options=base_options,
            running_mode=vision.RunningMode.IMAGE,
            num_faces=1,
            min_face_detection_confidence=0.5,
            min_face_presence_confidence=0.5,
            min_tracking_confidence=0.5,
        )
        self._landmarker = vision.FaceLandmarker.create_from_options(options)

        # Landmark indices for Left and Right eyes (same 478-point mesh layout)
        self.LEFT_EYE = [362, 385, 387, 263, 373, 380]
        self.RIGHT_EYE = [33, 160, 158, 133, 153, 144]

    def _euclidean_dist(self, p1, p2):
        return math.hypot(p1.x - p2.x, p1.y - p2.y)

    def _calculate_ear(self, landmarks, eye_indices):
        """
        Eye Aspect Ratio (EAR) Formula:
        EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)
        When the eye is open, EAR is ~0.25 - 0.35. When blinking, EAR drops below 0.21.
        """
        p1 = landmarks[eye_indices[0]]
        p2 = landmarks[eye_indices[1]]
        p3 = landmarks[eye_indices[2]]
        p4 = landmarks[eye_indices[3]]
        p5 = landmarks[eye_indices[4]]
        p6 = landmarks[eye_indices[5]]

        vertical_1 = self._euclidean_dist(p2, p6)
        vertical_2 = self._euclidean_dist(p3, p5)
        horizontal = self._euclidean_dist(p1, p4)

        if horizontal == 0:
            return 0.3
        return (vertical_1 + vertical_2) / (2.0 * horizontal)

    def start(self):
        if self.running:
            return
        self.running = True
        self.thread = threading.Thread(target=self._capture_loop, daemon=True)
        self.thread.start()

    def stop(self):
        self.running = False

    def set_camera_enabled(self, enabled: bool):
        self.camera_enabled = enabled
        if not enabled:
            self.face_detected = False
            self.eye_strain_detected = False
            self.slouch_detected = False

    def _capture_loop(self):
        cap = None
        EAR_THRESHOLD = 0.21          # Below this = eyes closed (blink)
        LOW_BLINK_THRESHOLD = 10.0    # Fewer than 10 blinks/min = digital eye strain
        SLOUCH_SCALE_FACTOR = 1.25    # Face looks 25% larger = leaning too close/slouching

        while self.running:
            if not self.camera_enabled:
                if cap is not None:
                    cap.release()
                    cap = None
                time.sleep(0.5)
                continue

            if cap is None:
                # CAP_DSHOW opens Windows webcams much faster without lag
                cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 320)   # Low res saves CPU & battery
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 240)

            success, frame = cap.read()
            if not success:
                time.sleep(0.5)
                continue

            # Convert BGR image to RGB and wrap in MediaPipe Image object (RAM only)
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)
            results = self._landmarker.detect(mp_image)

            # Immediately drop frame references so video is never kept in memory
            del frame
            del rgb_frame
            del mp_image

            now = time.time()

            if results.face_landmarks:
                self.face_detected = True
                landmarks = results.face_landmarks[0]

                # 1. Calculate average Eye Aspect Ratio (EAR)
                left_ear = self._calculate_ear(landmarks, self.LEFT_EYE)
                right_ear = self._calculate_ear(landmarks, self.RIGHT_EYE)
                avg_ear = (left_ear + right_ear) / 2.0

                # Detect transition from open -> closed -> open as 1 complete blink
                if avg_ear < EAR_THRESHOLD:
                    self._eye_closed = True
                else:
                    if self._eye_closed:
                        self._blink_timestamps.append(now)
                        self._eye_closed = False

                # Remove blinks older than 60 seconds (rolling 1-minute window)
                while self._blink_timestamps and (now - self._blink_timestamps[0] > 60.0):
                    self._blink_timestamps.popleft()

                self.blinks_per_minute = float(len(self._blink_timestamps))
                self.eye_strain_detected = self.blinks_per_minute < LOW_BLINK_THRESHOLD

                # 2. Posture / Lean-In Detection via outer eye corner distance
                outer_left = landmarks[263]
                outer_right = landmarks[33]
                current_eye_span = self._euclidean_dist(outer_left, outer_right)

                if self._baseline_eye_width is None:
                    self._baseline_eye_width = current_eye_span
                else:
                    self.slouch_detected = current_eye_span > (self._baseline_eye_width * SLOUCH_SCALE_FACTOR)
            else:
                self.face_detected = False

            # Run at ~10 FPS (sleep 0.1s) to keep laptop CPU usage minimal
            time.sleep(0.1)

        if cap is not None:
            cap.release()