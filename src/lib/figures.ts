import type { FigureCell, FigureSpec, FillStyle, Shape, ShapeKind } from '../types';

export const SHAPE_KINDS: ShapeKind[] = [
  'circle',
  'square',
  'triangle',
  'star',
  'pentagon',
  'diamond',
  'hexagon',
  'arrow',
  'heart',
  'moon',
];

export const FILLS: FillStyle[] = ['solid', 'outline', 'hatch', 'dots', 'cross'];

export function shape(kind: ShapeKind, opts: Partial<Omit<Shape, 'kind'>> = {}): Shape {
  return { kind, fill: 'solid', scale: 1, rotation: 0, ...opts };
}

export function cell(shapes: Shape[]): FigureCell {
  return { shapes };
}

export function emptyCell(): FigureCell {
  return { shapes: [] };
}

export function qCell(): FigureCell {
  return { shapes: [], question: true };
}

export function plusCell(): FigureCell {
  return { shapes: [], plus: true };
}

export function one(kind: ShapeKind, opts: Partial<Omit<Shape, 'kind'>> = {}): FigureCell {
  return cell([shape(kind, opts)]);
}

export function figure(cells: FigureCell[], cols: number, opts: Partial<FigureSpec> = {}): FigureSpec {
  const rows = Math.ceil(cells.length / cols);
  return { rows, cols, cells, showGrid: false, ...opts };
}

export function rowFigure(cells: FigureCell[]): FigureSpec {
  return figure(cells, cells.length);
}

export function matrixFigure(cells: FigureCell[], cols = 3): FigureSpec {
  return figure(cells, cols, { showGrid: true });
}

/** A single-shape option figure. */
export function shapeFigure(s: Shape): FigureSpec {
  return figure([cell([s])], 1);
}

/** Build a row of count identical shapes (used in count questions). */
export function countFigure(counts: number[], kinds: ShapeKind[], fill: FillStyle = 'solid'): FigureSpec {
  return rowFigure(
    counts.map((count, index) =>
      cell(Array.from({ length: count }, () => shape(kinds[index % kinds.length], { fill }))),
    ),
  );
}
