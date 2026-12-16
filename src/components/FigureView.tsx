import { useId } from 'react';
import type { FigureSpec, Shape } from '../types';

const INK = '#232030';

function points(cx: number, cy: number, r: number, sides: number, rotation = -90): string {
  return Array.from({ length: sides }, (_, i) => {
    const angle = ((rotation + (360 / sides) * i) * Math.PI) / 180;
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

function starPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = ((-90 + i * 36) * Math.PI) / 180;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

function fillFor(shape: Shape, patternId: string): string {
  switch (shape.fill) {
    case 'outline':
      return '#ffffff';
    case 'hatch':
      return `url(#${patternId}-hatch)`;
    case 'dots':
      return `url(#${patternId}-dots)`;
    case 'cross':
      return `url(#${patternId}-cross)`;
    case 'solid':
    default:
      return shape.color ?? INK;
  }
}

function ShapeGlyph({
  shape,
  cx,
  cy,
  cellSize,
  patternId,
}: {
  shape: Shape;
  cx: number;
  cy: number;
  cellSize: number;
  patternId: string;
}) {
  const scale = shape.scale ?? 1;
  const r = cellSize * 0.34 * scale;
  const fill = fillFor(shape, patternId);
  const x = cx + (shape.dx ?? 0) * cellSize;
  const y = cy + (shape.dy ?? 0) * cellSize;
  const transformParts: string[] = [`translate(${x} ${y})`];
  if (shape.rotation) transformParts.push(`rotate(${shape.rotation})`);
  if (shape.mirrored) transformParts.push('scale(-1 1)');
  transformParts.push(`translate(${-x} ${-y})`);
  const transform = transformParts.join(' ');
  const common = { fill, stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const };

  let glyph: React.ReactNode;
  switch (shape.kind) {
    case 'circle':
      glyph = <circle cx={x} cy={y} r={r} {...common} />;
      break;
    case 'square':
      glyph = <rect x={x - r} y={y - r} width={r * 2} height={r * 2} {...common} />;
      break;
    case 'triangle':
      glyph = <polygon points={points(x, y, r * 1.1, 3)} {...common} />;
      break;
    case 'star':
      glyph = <polygon points={starPoints(x, y, r * 1.15)} {...common} />;
      break;
    case 'pentagon':
      glyph = <polygon points={points(x, y, r * 1.05, 5)} {...common} />;
      break;
    case 'diamond':
      glyph = (
        <polygon
          points={`${x},${y - r * 1.15} ${x + r * 0.8},${y} ${x},${y + r * 1.15} ${x - r * 0.8},${y}`}
          {...common}
        />
      );
      break;
    case 'hexagon':
      glyph = <polygon points={points(x, y, r * 1.05, 6, 0)} {...common} />;
      break;
    case 'arrow':
      glyph = (
        <polygon
          points={`${x - r * 1.05},${y - r * 0.5} ${x + r * 0.25},${y - r * 0.5} ${x + r * 0.25},${y - r * 1.05} ${x + r * 1.05},${y} ${x + r * 0.25},${y + r * 1.05} ${x + r * 0.25},${y + r * 0.5} ${x - r * 1.05},${y + r * 0.5}`}
          {...common}
        />
      );
      break;
    case 'heart':
      glyph = (
        <path
          d={`M ${x} ${y + r * 0.9} C ${x - r * 1.5} ${y - r * 0.2} ${x - r * 0.7} ${y - r * 1.2} ${x} ${y - r * 0.45} C ${x + r * 0.7} ${y - r * 1.2} ${x + r * 1.5} ${y - r * 0.2} ${x} ${y + r * 0.9} Z`}
          {...common}
        />
      );
      break;
    case 'segment': {
      // Drawn horizontally; the group transform applies shape.rotation.
      const half = (cellSize * scale) / 2;
      glyph = (
        <line
          x1={x - half}
          y1={y}
          x2={x + half}
          y2={y}
          stroke={INK}
          strokeWidth={Math.max(2, cellSize * 0.035)}
          strokeLinecap="round"
        />
      );
      break;
    }
    case 'moon':
      glyph = (
        <path
          d={`M ${x + r * 0.55} ${y - r * 1.05} A ${r * 1.05} ${r * 1.05} 0 1 0 ${x + r * 0.55} ${y + r * 1.05} A ${r * 0.8} ${r * 0.8} 0 1 1 ${x + r * 0.55} ${y - r * 1.05} Z`}
          {...common}
        />
      );
      break;
    default:
      glyph = <circle cx={x} cy={y} r={r} {...common} />;
  }

  return <g transform={transform}>{glyph}</g>;
}

export default function FigureView({
  figure,
  label = 'ציור לשאלה',
  className,
  cellHighlights,
}: {
  figure: FigureSpec;
  label?: string;
  className?: string;
  /** Optional per-cell background highlight colors (cell index -> CSS color). */
  cellHighlights?: Record<number, string>;
}) {
  const rawId = useId().replace(/[^A-Za-z0-9]/g, '');
  const patternId = `fig-${rawId}`;
  const cellSize = figure.cellSize ?? 72;
  const width = figure.cols * cellSize;
  const height = figure.rows * cellSize;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      focusable="false"
    >
      <defs>
        <pattern id={`${patternId}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="8" stroke={INK} strokeWidth="2" />
        </pattern>
        <pattern id={`${patternId}-dots`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#ffffff" />
          <circle cx="3" cy="3" r="1.8" fill={INK} />
          <circle cx="8" cy="8" r="1.8" fill={INK} />
        </pattern>
        <pattern id={`${patternId}-cross`} width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#ffffff" />
          <path d="M0 0 L9 9 M9 0 L0 9" stroke={INK} strokeWidth="1.4" />
        </pattern>
      </defs>
      {figure.cells.map((figureCell, index) => {
        const col = index % figure.cols;
        const row = Math.floor(index / figure.cols);
        const x = col * cellSize;
        const y = row * cellSize;
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;
        return (
          <g key={index}>
            {figure.showGrid ? (
              <rect x={x} y={y} width={cellSize} height={cellSize} fill="#ffffff" stroke="#9b97ad" strokeWidth="1.5" />
            ) : null}
            {cellHighlights?.[index] ? (
              <rect
                x={x + 3}
                y={y + 3}
                width={cellSize - 6}
                height={cellSize - 6}
                fill={cellHighlights[index]}
                opacity="0.55"
              />
            ) : null}
            {figureCell.question ? (
              <>
                <rect x={x + 4} y={y + 4} width={cellSize - 8} height={cellSize - 8} rx="10" fill="#fff3bf" stroke={INK} strokeWidth="2" />
                <text x={cx} y={cy + cellSize * 0.16} textAnchor="middle" fontSize={cellSize * 0.45} fontWeight="700" fill={INK}>
                  ?
                </text>
              </>
            ) : figureCell.plus ? (
              <g stroke={INK} strokeWidth="6" strokeLinecap="round">
                <line x1={cx - cellSize * 0.22} y1={cy} x2={cx + cellSize * 0.22} y2={cy} />
                <line x1={cx} y1={cy - cellSize * 0.22} x2={cx} y2={cy + cellSize * 0.22} />
              </g>
            ) : (
              figureCell.shapes.map((shape, shapeIndex) => (
                <ShapeGlyph key={shapeIndex} shape={shape} cx={cx} cy={cy} cellSize={cellSize} patternId={patternId} />
              ))
            )}
          </g>
        );
      })}
    </svg>
  );
}
