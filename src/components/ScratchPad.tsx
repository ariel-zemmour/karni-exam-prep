import { useEffect, useRef, useState } from 'react';
import { he } from '../i18n/he';

type Tool = 'pen' | 'eraser';
type PenSize = 'small' | 'medium' | 'large';

const PEN_WIDTHS: Record<PenSize, number> = { small: 2, medium: 4, large: 7 };

/**
 * §47 exam scratch area (exams only — never on review sheets): a
 * freehand canvas (pen/eraser, pointer events) plus a typed-notes
 * textarea. Content lives ONLY in the parent's memory for the current
 * attempt: never written to storage, never sent anywhere, never shown
 * in the review/print, and cleared when the attempt ends or the page
 * reloads. There is no calculator. The parent keeps the strokes/notes
 * across pause (§46) because this component unmounts while paused.
 */
export interface ScratchState {
  strokes: { tool: Tool; size: PenSize; points: { x: number; y: number }[] }[];
  notes: string;
}

export default function ScratchPad({
  clearSignal,
  onClose,
  state,
  onStateChange,
}: {
  /** Increment to clear both surfaces (attempt end: check / early end). */
  clearSignal: number;
  onClose: () => void;
  /** Parent-owned scratch state (survives pause unmount). */
  state: ScratchState;
  onStateChange: (next: ScratchState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const currentStrokeRef = useRef<{ x: number; y: number }[] | null>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [penSize, setPenSize] = useState<PenSize>('medium');
  const [hasInk, setHasInk] = useState(state.strokes.some((s) => s.tool === 'pen'));
  const clearSignalRef = useRef(clearSignal);
  const stateRef = useRef(state);
  stateRef.current = state;

  const clearAll = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onStateChange({ strokes: [], notes: '' });
    setHasInk(false);
    currentStrokeRef.current = null;
  };

  // Only an explicit attempt-end signal clears the content.
  useEffect(() => {
    if (clearSignalRef.current === clearSignal) return;
    clearSignalRef.current = clearSignal;
    clearAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearSignal]);

  const drawStroke = (
    ctx: CanvasRenderingContext2D,
    stroke: ScratchState['strokes'][number],
  ) => {
    if (stroke.points.length === 0) return;
    ctx.save();
    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = PEN_WIDTHS[stroke.size] * 3;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#24306e';
      ctx.lineWidth = PEN_WIDTHS[stroke.size];
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (const point of stroke.points.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.restore();
  };

  const redrawFromState = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of stateRef.current.strokes) drawStroke(ctx, stroke);
    if (currentStrokeRef.current && currentStrokeRef.current.length > 0) {
      drawStroke(ctx, {
        tool,
        size: penSize,
        points: currentStrokeRef.current,
      });
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const fit = () => {
      const width = parent?.clientWidth ?? 320;
      if (Math.abs(canvas.width - Math.round(width)) > 2 || Math.abs(canvas.height - 260) > 2) {
        canvas.width = Math.round(width);
        canvas.height = 260;
      }
      redrawFromState();
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (ro && parent) ro.observe(parent);
    return () => ro?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pointFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const strokeTo = (point: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const last = lastPointRef.current ?? point;
    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = PEN_WIDTHS[penSize] * 3;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#24306e';
      ctx.lineWidth = PEN_WIDTHS[penSize];
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.restore();
    lastPointRef.current = point;
    if (tool === 'pen') setHasInk(true);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const point = pointFromEvent(e);
    lastPointRef.current = point;
    currentStrokeRef.current = [point];
    strokeTo(point);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const point = pointFromEvent(e);
    (currentStrokeRef.current ??= []).push(point);
    strokeTo(point);
  };

  const endStroke = () => {
    if (drawingRef.current && currentStrokeRef.current) {
      onStateChange({
        ...stateRef.current,
        strokes: [
          ...stateRef.current.strokes,
          { tool, size: penSize, points: currentStrokeRef.current },
        ],
      });
    }
    drawingRef.current = false;
    lastPointRef.current = null;
    currentStrokeRef.current = null;
  };

  return (
    <section className="card scratch-pad" aria-label={he.quiz.scratchTitle}>
      <div className="scratch-head">
        <h3 style={{ margin: 0 }}>✏️ {he.quiz.scratchTitle}</h3>
        <div className="chip-row">
          <button type="button" className="button small" onClick={clearAll}>
            🧹 {he.quiz.scratchClear}
          </button>
          <button type="button" className="button small" onClick={onClose}>
            ✕ {he.quiz.scratchClose}
          </button>
        </div>
      </div>

      <div className="scratch-tools" role="group" aria-label={he.quiz.scratchTools}>
        <button
          type="button"
          className={tool === 'pen' ? 'chip-button active small-chip' : 'chip-button small-chip'}
          aria-pressed={tool === 'pen'}
          onClick={() => setTool('pen')}
        >
          🖊️ {he.quiz.scratchPen}
        </button>
        <button
          type="button"
          className={tool === 'eraser' ? 'chip-button active small-chip' : 'chip-button small-chip'}
          aria-pressed={tool === 'eraser'}
          onClick={() => setTool('eraser')}
        >
          🧽 {he.quiz.scratchEraser}
        </button>
        <label className="scratch-size">
          {he.quiz.scratchPenSize}
          <select
            value={penSize}
            onChange={(e) => setPenSize(e.target.value as PenSize)}
            aria-label={he.quiz.scratchPenSize}
          >
            <option value="small">{he.quiz.scratchSizeSmall}</option>
            <option value="medium">{he.quiz.scratchSizeMedium}</option>
            <option value="large">{he.quiz.scratchSizeLarge}</option>
          </select>
        </label>
      </div>

      <canvas
        ref={canvasRef}
        className="scratch-canvas"
        data-has-ink={hasInk ? 'true' : 'false'}
        aria-label={he.quiz.scratchDrawLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onPointerLeave={endStroke}
      />

      <label htmlFor="scratch-notes" className="field-label">
        {he.quiz.scratchNotesLabel}
      </label>
      <textarea
        id="scratch-notes"
        className="scratch-notes"
        value={state.notes}
        placeholder={he.quiz.scratchNotesPlaceholder}
        onChange={(e) => onStateChange({ ...stateRef.current, notes: e.target.value })}
        rows={3}
      />
    </section>
  );
}
