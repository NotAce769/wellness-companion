import { useEffect, useState } from 'react';

interface PodoMeterProps {
  running: boolean;
  onToggle: () => void;
}

export default function PodoMeter({ running, onToggle }: PodoMeterProps) {
  const FOCUS_SECONDS = 25 * 60;
  const BREAK_SECONDS = 5 * 60;

  const [secondsLeft, setSecondsLeft] = useState<number>(FOCUS_SECONDS);
  const [isBreak, setIsBreak] = useState<boolean>(false);

  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextIsBreak = !isBreak;
          setIsBreak(nextIsBreak);
          return nextIsBreak ? BREAK_SECONDS : FOCUS_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, isBreak]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span
        style={{
          fontSize: '11px',
          fontWeight: 700,
          textTransform: 'uppercase',
          padding: '2px 6px',
          borderRadius: '4px',
          backgroundColor: isBreak ? '#10b981' : '#0284c7',
          color: '#fff',
        }}
      >
        {isBreak ? 'Break' : 'Focus'}
      </span>

      <span
        style={{
          fontFamily: 'monospace',
          fontSize: '16px',
          fontWeight: 'bold',
          color: running ? '#f8fafc' : '#64748b',
        }}
      >
        {mins}:{secs}
      </span>

      <button
        onClick={onToggle}
        title="Toggle Podo-Meter (Ctrl+Shift+P)"
        style={{
          backgroundColor: running ? '#1e293b' : '#334155',
          color: running ? '#38bdf8' : '#94a3b8',
          border: '1px solid #475569',
          borderRadius: '6px',
          padding: '4px 8px',
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: 600,
        }}
      >
        {running ? '⏸' : '▶'}
      </button>
    </div>
  );
}