import { useMemo, useState } from 'react';

const COLORS = ['#5b4bdb', '#f5a623', '#39b58a', '#ef5d8f', '#3aa7e0'];

interface Piece {
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  rotate: number;
}

/** Celebratory falling pieces; disabled entirely for reduced-motion users. */
export default function Confetti({ active }: { active: boolean }) {
  const [reducedMotion] = useState<boolean>(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37 + 11) % 100,
        delay: (i % 10) * 0.18,
        duration: 2.4 + (i % 5) * 0.35,
        color: COLORS[i % COLORS.length],
        size: 8 + (i % 4) * 3,
        rotate: (i * 53) % 360,
      })),
    [],
  );

  if (!active || reducedMotion) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * 0.55,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            transform: `rotate(${piece.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
