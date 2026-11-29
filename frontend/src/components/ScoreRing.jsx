import { useEffect, useRef, useState } from 'react';

// Animated circular ATS score ring. Counts the number up from 0 and sweeps
// the ring stroke in sync, once, on mount / whenever `score` changes.
export default function ScoreRing({ score = 0, size = 128, strokeWidth = 10 }) {
  const [displayScore, setDisplayScore] = useState(0);
  const frameRef = useRef(null);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const offset = circumference * (1 - progress);

  const color = score >= 75 ? '#2F5D50' : score >= 50 ? '#C1622D' : '#B3433A';

  useEffect(() => {
    const duration = 900;
    const start = performance.now();
    const endValue = Math.round(score);

    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setDisplayScore(Math.round(endValue * eased));
      if (t < 1) frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [score]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#DCD7CB" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.33, 1, 0.68, 1), stroke 0.4s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl text-ink leading-none">{displayScore}</span>
        <span className="text-[10px] uppercase tracking-wide text-ink/40 mt-1">/ 100</span>
      </div>
    </div>
  );
}
