import type { GameId } from './meta';

/**
 * Simple inline-SVG icons tied to each game's mechanic (§19.3) — site
 * palette only, no emoji, no copied artwork.
 */
export default function GameIcon({
  gameId,
  className,
}: {
  gameId: GameId;
  className?: string;
}) {
  const common = {
    viewBox: '0 0 48 48',
    className,
    'aria-hidden': true,
    focusable: false,
  } as const;
  switch (gameId) {
    case 'memory':
      return (
        <svg {...common}>
          <rect x="6" y="10" width="20" height="28" rx="4" fill="#fff" stroke="#5b4bdb" strokeWidth="3" transform="rotate(-8 16 24)" />
          <rect x="22" y="10" width="20" height="28" rx="4" fill="#5b4bdb" stroke="#241d4f" strokeWidth="3" transform="rotate(8 32 24)" />
          <circle cx="16" cy="24" r="5" fill="#f5a623" transform="rotate(-8 16 24)" />
          <circle cx="32" cy="24" r="5" fill="#fff" transform="rotate(8 32 24)" />
        </svg>
      );
    case 'mathRace':
      return (
        <svg {...common}>
          <line x1="10" y1="6" x2="10" y2="42" stroke="#241d4f" strokeWidth="4" strokeLinecap="round" />
          <rect x="10" y="6" width="26" height="18" fill="#fff" stroke="#241d4f" strokeWidth="2" />
          {[0, 1].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={10 + c * 9 - (r === 1 ? 4 : 0)}
                y={6 + r * 9}
                width="9"
                height="9"
                fill={r === 0 ? (c % 2 === 0 ? '#241d4f' : '#fff') : c % 2 === 0 ? '#fff' : '#241d4f'}
                stroke="#241d4f"
                strokeWidth="1.5"
              />
            )),
          )}
        </svg>
      );
    case 'series':
      return (
        <svg {...common}>
          <polyline points="8,36 20,26 32,16 42,8" fill="none" stroke="#5b4bdb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8" cy="36" r="4" fill="#f5a623" />
          <circle cx="20" cy="26" r="4" fill="#f5a623" />
          <circle cx="32" cy="16" r="4" fill="#f5a623" />
          <circle cx="42" cy="8" r="4" fill="#39b58a" />
        </svg>
      );
    case 'oddOne':
      return (
        <svg {...common}>
          <circle cx="13" cy="16" r="7" fill="#5b4bdb" />
          <circle cx="35" cy="16" r="7" fill="#5b4bdb" />
          <circle cx="13" cy="35" r="7" fill="#5b4bdb" />
          <rect x="28" y="28" width="14" height="14" rx="2" fill="#f5a623" />
        </svg>
      );
    case 'analogies':
      return (
        <svg {...common}>
          <rect x="5" y="8" width="17" height="12" rx="5" fill="#5b4bdb" />
          <rect x="26" y="28" width="17" height="12" rx="5" fill="#39b58a" />
          <text x="13" y="17" textAnchor="middle" fontSize="9" fill="#fff" fontWeight="bold">א</text>
          <text x="34" y="37" textAnchor="middle" fontSize="9" fill="#fff" fontWeight="bold">ב</text>
          <text x="24" y="27" textAnchor="middle" fontSize="12" fill="#241d4f" fontWeight="bold">=</text>
        </svg>
      );
    case 'ladder':
      return (
        <svg {...common}>
          <line x1="16" y1="6" x2="16" y2="42" stroke="#8b5e3c" strokeWidth="4" strokeLinecap="round" />
          <line x1="32" y1="6" x2="32" y2="42" stroke="#8b5e3c" strokeWidth="4" strokeLinecap="round" />
          {[12, 21, 30, 39].map((y) => (
            <line key={y} x1="16" y1={y} x2="32" y2={y} stroke="#a06a42" strokeWidth="4" strokeLinecap="round" />
          ))}
          <polygon points="32,42 32,30 42,36" fill="#f5a623" />
        </svg>
      );
    case 'shapes':
      return (
        <svg {...common}>
          <polygon points="24,6 40,24 24,42 8,24" fill="#5b4bdb" />
          <circle cx="24" cy="24" r="7" fill="#fff" />
          <polygon points="24,13 31,24 24,35 17,24" fill="#f5a623" />
        </svg>
      );
    case 'words':
      return (
        <svg {...common}>
          <rect x="5" y="14" width="12" height="20" rx="3" fill="#5b4bdb" transform="rotate(-8 11 24)" />
          <rect x="18" y="14" width="12" height="20" rx="3" fill="#39b58a" />
          <rect x="31" y="14" width="12" height="20" rx="3" fill="#f5a623" transform="rotate(8 37 24)" />
          <text x="11" y="28" textAnchor="middle" fontSize="11" fill="#fff" fontWeight="bold" transform="rotate(-8 11 24)">א</text>
          <text x="24" y="28" textAnchor="middle" fontSize="11" fill="#fff" fontWeight="bold">ב</text>
          <text x="37" y="28" textAnchor="middle" fontSize="11" fill="#fff" fontWeight="bold" transform="rotate(8 37 24)">ג</text>
        </svg>
      );
  }
}
