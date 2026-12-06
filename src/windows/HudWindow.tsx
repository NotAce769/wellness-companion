import { useEffect, useState } from 'react';
import PodoMeter from '../components/PodoMeter';

export default function HudWindow() {
  const [state, setState] = useState({
    visualBlurActive: false,
    breathingBorderActive: false,
    podoMeterRunning: true,
    telemetry: {
      camera_enabled: true,
      face_detected: false,
      blinks_per_minute: 16,
      eye_strain_detected: false,
      slouch_detected: false,
      fatigue_score: 0,
      stress_score: 0,
      in_flow_state: false,
      is_calibrating: false,
      calibration_remaining: 0,
    },
  });

  useEffect(() => {
    const api = (window as any).wellnessAPI;
    if (!api) return;

    api.getInitialState().then((initial: any) => setState(initial));
    api.onStateUpdate((updated: any) => setState(updated));
  }, []);

  const toggle = (feature: string) => {
    const api = (window as any).wellnessAPI;
    if (api) api.toggleFeature(feature);
  };

  const startCalibration = async () => {
    try {
      await fetch('http://127.0.0.1:8000/calibrate', { method: 'POST' });
    } catch (_err) {
      // Ignore if backend is busy
    }
  };

  const { telemetry } = state;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '10px 14px',
        margin: '6px',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        border: '1px solid rgba(148, 163, 184, 0.25)',
        borderRadius: '999px',
        boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
        color: '#f8fafc',
        WebkitAppRegion: 'drag',
      } as React.CSSProperties}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '7px',
          WebkitAppRegion: 'no-drag',
        } as React.CSSProperties}
      >
        <PodoMeter
          running={state.podoMeterRunning}
          onToggle={() => toggle('podoMeterRunning')}
        />

        {/* Phase 3 Badge: Live Blink Rate (bpm) & Posture Slouch */}
        <div
          title="Live on-device webcam blink rate & posture estimate"
          style={{
            fontSize: '11px',
            padding: '4px 8px',
            borderRadius: '999px',
            backgroundColor: '#1e293b',
            color: telemetry.eye_strain_detected || telemetry.slouch_detected ? '#fbbf24' : '#94a3b8',
            border: '1px solid #334155',
            whiteSpace: 'nowrap',
          }}
        >
          {telemetry.face_detected
            ? `${Math.round(telemetry.blinks_per_minute)} bpm${telemetry.slouch_detected ? ' · Slouch!' : ''}`
            : 'No face'}
        </div>

        {/* Phase 4 Badge: Estimated Fatigue & Stress / Flow Shield */}
        <div
          title="Estimated Fatigue (F) & Stress (S) scores (0-100, non-medical)"
          style={{
            fontSize: '11px',
            padding: '4px 8px',
            borderRadius: '999px',
            backgroundColor: '#1e293b',
            color: telemetry.stress_score >= 60 ? '#2dd4bf' : telemetry.fatigue_score >= 50 ? '#fbbf24' : '#94a3b8',
            border: '1px solid #334155',
            whiteSpace: 'nowrap',
          }}
        >
          {telemetry.in_flow_state
            ? '🛡️ Flow'
            : `F:${Math.round(telemetry.fatigue_score)} S:${Math.round(telemetry.stress_score)}`}
        </div>

        {/* 60s Personal Calibration Button */}
        <button
          onClick={startCalibration}
          disabled={telemetry.is_calibrating}
          title="Record 60 seconds of normal work to calibrate your personal baseline"
          style={{
            backgroundColor: telemetry.is_calibrating ? '#0284c7' : '#1e293b',
            color: '#e2e8f0',
            border: '1px solid #475569',
            borderRadius: '999px',
            padding: '5px 9px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          {telemetry.is_calibrating ? `Cal ${telemetry.calibration_remaining}s` : '🎯 Cal'}
        </button>

        {/* Instant Eye-Strain Vignette Toggle */}
        <button
          onClick={() => toggle('visualBlurActive')}
          title="Toggle Eye-Strain Filter (Ctrl+Shift+V)"
          style={{
            backgroundColor: state.visualBlurActive ? '#f59e0b' : '#1e293b',
            color: state.visualBlurActive ? '#0f172a' : '#cbd5e1',
            border: '1px solid #475569',
            borderRadius: '999px',
            padding: '5px 9px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          👁 {state.visualBlurActive ? 'ON' : 'OFF'}
        </button>

        {/* Instant 4-7-8 Breathing Border Toggle */}
        <button
          onClick={() => toggle('breathingBorderActive')}
          title="Toggle 4-7-8 Breathing Border"
          style={{
            backgroundColor: state.breathingBorderActive ? '#14b8a6' : '#1e293b',
            color: state.breathingBorderActive ? '#0f172a' : '#cbd5e1',
            border: '1px solid #475569',
            borderRadius: '999px',
            padding: '5px 9px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          🌬 {state.breathingBorderActive ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}