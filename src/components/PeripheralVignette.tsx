interface PeripheralVignetteProps {
  active: boolean;
  dampened?: boolean; // True when Flow-State Shield is active
}

export default function PeripheralVignette({ active, dampened = false }: PeripheralVignetteProps) {
  const targetOpacity = !active ? 0 : dampened ? 0.35 : 1;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        opacity: targetOpacity,
        transition: 'opacity 1.5s ease-in-out',
        background:
          'radial-gradient(circle at center, rgba(15, 23, 42, 0) 48%, rgba(15, 23, 42, 0.55) 85%, rgba(30, 27, 24, 0.82) 100%)',
        boxShadow: 'inset 0 0 80px rgba(245, 158, 11, 0.18)',
      }}
    />
  );
}