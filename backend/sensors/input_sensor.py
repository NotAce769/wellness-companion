import time
import math
import threading
from collections import deque
from pynput import keyboard, mouse


class InputSensor:
    def __init__(self):
        self.running = False
        self._kb_listener = None
        self._mouse_listener = None
        self._lock = threading.Lock()

        # Rolling 30-second buffers (timestamps and coordinates only—NEVER key characters)
        self._key_timestamps = deque()
        self._mouse_points = deque()  # Stores (timestamp, x, y)

        # Live computed metrics
        self.keys_per_minute = 0.0
        self.typing_irregularity = 0.0  # High variance = erratic/frustrated bursts
        self.mouse_jitter_score = 0.0   # High score = sharp, frantic direction reversals

    def _on_key_press(self, _key):
        # PRIVACY RULE: _key is intentionally ignored; only the timestamp is recorded
        now = time.time()
        with self._lock:
            self._key_timestamps.append(now)

    def _on_mouse_move(self, x, y):
        now = time.time()
        with self._lock:
            # Sample at most every 50ms (20Hz) to keep CPU usage near zero
            if not self._mouse_points or (now - self._mouse_points[-1][0] >= 0.05):
                self._mouse_points.append((now, x, y))

    def start(self):
        if self.running:
            return
        self.running = True
        self._kb_listener = keyboard.Listener(on_press=self._on_key_press)
        self._mouse_listener = mouse.Listener(on_move=self._on_mouse_move)
        self._kb_listener.start()
        self._mouse_listener.start()

    def stop(self):
        self.running = False
        if self._kb_listener:
            self._kb_listener.stop()
        if self._mouse_listener:
            self._mouse_listener.stop()

    def compute_metrics(self):
        """Calculates current KPM, typing irregularity, and mouse jitter over the last 30s."""
        now = time.time()
        window = 30.0

        with self._lock:
            # Trim events older than 30 seconds
            while self._key_timestamps and (now - self._key_timestamps[0] > window):
                self._key_timestamps.popleft()
            while self._mouse_points and (now - self._mouse_points[0][0] > window):
                self._mouse_points.popleft()

            keys = list(self._key_timestamps)
            points = list(self._mouse_points)

        # 1. Keys Per Minute (scaled from 30s window)
        self.keys_per_minute = len(keys) * (60.0 / window)

        # 2. Typing Irregularity (Standard Deviation of intervals between keystrokes)
        if len(keys) >= 4:
            intervals = [keys[i] - keys[i - 1] for i in range(1, len(keys)) if (keys[i] - keys[i - 1]) < 2.0]
            if len(intervals) >= 3:
                mean_gap = sum(intervals) / len(intervals)
                variance = sum((g - mean_gap) ** 2 for g in intervals) / len(intervals)
                self.typing_irregularity = math.sqrt(variance)
            else:
                self.typing_irregularity = 0.0
        else:
            self.typing_irregularity = 0.0

        # 3. Mouse Jitter (Sharp angle reversals > 110 degrees during fast movement)
        sharp_turns = 0
        total_segments = 0
        if len(points) >= 4:
            for i in range(2, len(points)):
                _, x1, y1 = points[i - 2]
                _, x2, y2 = points[i - 1]
                _, x3, y3 = points[i]

                dx1, dy1 = x2 - x1, y2 - y1
                dx2, dy2 = x3 - x2, y3 - y2
                mag1 = math.hypot(dx1, dy1)
                mag2 = math.hypot(dx2, dy2)

                # Ignore tiny micro-movements (< 5 pixels)
                if mag1 > 5 and mag2 > 5:
                    total_segments += 1
                    dot = (dx1 * dx2) + (dy1 * dy2)
                    cos_angle = max(-1.0, min(1.0, dot / (mag1 * mag2)))
                    angle_deg = math.degrees(math.acos(cos_angle))
                    if angle_deg > 110.0:
                        sharp_turns += 1

        if total_segments >= 5:
            self.mouse_jitter_score = min(100.0, (sharp_turns / total_segments) * 200.0)
        else:
            self.mouse_jitter_score = 0.0

        return {
            "keys_per_minute": round(self.keys_per_minute, 1),
            "typing_irregularity": round(self.typing_irregularity, 3),
            "mouse_jitter_score": round(self.mouse_jitter_score, 1),
        }