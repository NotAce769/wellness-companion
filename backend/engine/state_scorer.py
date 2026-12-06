import time


class StateScorer:
    def __init__(self):
        # Personal baseline values (updated during 60s calibration)
        self.baseline_bpm = 15.0
        self.baseline_kpm = 120.0
        self.baseline_jitter = 15.0

        # Calibration state
        self.is_calibrating = False
        self.calibration_start = 0.0
        self._cal_bpm_samples = []
        self._cal_kpm_samples = []
        self._cal_jitter_samples = []

    def start_calibration(self):
        """Begins a 60-second baseline recording session."""
        self.is_calibrating = True
        self.calibration_start = time.time()
        self._cal_bpm_samples.clear()
        self._cal_kpm_samples.clear()
        self._cal_jitter_samples.clear()

    def evaluate(self, vision_data: dict, input_data: dict) -> dict:
        now = time.time()
        calibration_remaining = 0

        # Handle active 60-second calibration recording
        if self.is_calibrating:
            elapsed = now - self.calibration_start
            calibration_remaining = max(0, int(60 - elapsed))

            if vision_data["face_detected"]:
                self._cal_bpm_samples.append(vision_data["blinks_per_minute"])
            if input_data["keys_per_minute"] > 10:
                self._cal_kpm_samples.append(input_data["keys_per_minute"])
            self._cal_jitter_samples.append(input_data["mouse_jitter_score"])

            if elapsed >= 60.0:
                self.is_calibrating = False
                if self._cal_bpm_samples:
                    self.baseline_bpm = max(8.0, sum(self._cal_bpm_samples) / len(self._cal_bpm_samples))
                if self._cal_kpm_samples:
                    self.baseline_kpm = max(40.0, sum(self._cal_kpm_samples) / len(self._cal_kpm_samples))
                if self._cal_jitter_samples:
                    self.baseline_jitter = max(5.0, sum(self._cal_jitter_samples) / len(self._cal_jitter_samples))

        # --- 1. Estimated Fatigue Score (0 - 100) ---
        # Driven by drop in blink rate below personal baseline + posture slouch
        bpm = vision_data["blinks_per_minute"]
        blink_deficit = max(0.0, (self.baseline_bpm - bpm) / max(1.0, self.baseline_bpm))
        fatigue_score = blink_deficit * 70.0
        if vision_data["slouch_detected"]:
            fatigue_score += 25.0
        fatigue_score = round(min(100.0, fatigue_score), 1)

        # --- 2. Estimated Stress Score (0 - 100) ---
        # Driven by mouse jitter spikes above baseline + erratic typing bursts
        jitter_excess = max(0.0, input_data["mouse_jitter_score"] - self.baseline_jitter)
        irregularity_penalty = min(40.0, input_data["typing_irregularity"] * 80.0)
        stress_score = round(min(100.0, (jitter_excess * 1.1) + irregularity_penalty), 1)

        # --- 3. Flow-State Shield Detection ---
        # Deep focus = steady, rhythmic typing (>= 75% of baseline KPM) with low jitter & low stress
        in_flow_state = (
            input_data["keys_per_minute"] >= (self.baseline_kpm * 0.75)
            and input_data["typing_irregularity"] < 0.28
            and stress_score < 45.0
        )

        # Trigger 4-7-8 Breathing Border when estimated stress >= 60
        high_stress_detected = stress_score >= 60.0

        return {
            "fatigue_score": fatigue_score,
            "stress_score": stress_score,
            "in_flow_state": in_flow_state,
            "high_stress_detected": high_stress_detected,
            "is_calibrating": self.is_calibrating,
            "calibration_remaining": calibration_remaining,
        }