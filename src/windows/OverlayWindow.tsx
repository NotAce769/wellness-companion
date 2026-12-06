import { useEffect, useState } from 'react';
import PeripheralVignette from '../components/PeripheralVignette';
import BreathingBorder from '../components/BreathingBorder';

export default function OverlayWindow() {
  const [state, setState] = useState({
    visualBlurActive: false,
    breathingBorderActive: false,
    telemetry: {
      in_flow_state: false,
    },
  });

  useEffect(() => {
    const api = (window as any).wellnessAPI;
    if (!api) return;

    api.getInitialState().then((initial: any) => setState(initial));
    api.onStateUpdate((updated: any) => setState(updated));
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: 'transparent' }}>
      <PeripheralVignette
        active={state.visualBlurActive}
        dampened={state.telemetry?.in_flow_state}
      />
      <BreathingBorder active={state.breathingBorderActive} />
    </div>
  );
}