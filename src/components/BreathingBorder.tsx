interface BreathingBorderProps {
  active: boolean;
}

export default function BreathingBorder({ active }: BreathingBorderProps) {
  if (!active) return null;

  return (
    <>
      <style>
        {`
          @keyframes breathe478 {
            /* 0% to 21% (4 seconds): Inhale - border brightens & thickens slightly */
            0% {
              box-shadow: inset 0 0 0 3px rgba(45, 212, 191, 0.25);
            }
            21% {
              box-shadow: inset 0 0 12px 4px rgba(45, 212, 191, 0.95);
            }
            /* 21% to 58% (7 seconds): Hold - steady calming teal pulse */
            58% {
              box-shadow: inset 0 0 14px 4px rgba(56, 189, 248, 0.95);
            }
            /* 58% to 100% (8 seconds): Exhale - slowly softens */
            100% {
              box-shadow: inset 0 0 0 3px rgba(45, 212, 191, 0.25);
            }
          }
        `}
      </style>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          animation: 'breathe478 19s infinite ease-in-out',
        }}
      />
    </>
  );
}