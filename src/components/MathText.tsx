import type { ReactNode } from 'react';

/**
 * Math runs are rendered left-to-right inside RTL Hebrew text, the way
 * exercises are written on paper: numbers, operators and single-letter
 * variables keep their LTR order, while the surrounding Hebrew stays
 * RTL. A run is a maximal sequence containing at least one digit or
 * variable and only formula characters (digits, Latin single letters,
 * operators, parentheses, %, fractions, separators, spaces).
 */
const FORMULA_CHAR = /[\dA-Za-z+\-−×÷*/%=().,:\s□]/;
const HAS_FORMULA_MARK = /[\dA-Za-z□]/;

export function splitMathRuns(text: string): { text: string; math: boolean }[] {
  const parts: { text: string; math: boolean }[] = [];
  let current = '';
  let currentMath = false;

  const flush = () => {
    if (!current) return;
    parts.push({ text: current, math: currentMath && HAS_FORMULA_MARK.test(current) });
    current = '';
    currentMath = false;
  };

  for (const ch of text) {
    const isFormula = FORMULA_CHAR.test(ch);
    if (isFormula) {
      if (!currentMath && current && HAS_FORMULA_MARK.test(current)) {
        // unreachable in practice; kept for clarity
      }
      if (!currentMath && current.trim() !== '' && !HAS_FORMULA_MARK.test(current)) {
        flush();
      }
      if (HAS_FORMULA_MARK.test(ch)) currentMath = true;
      current += ch;
    } else if (currentMath) {
      // Hebrew (or other non-formula) text ends the math run. Trailing
      // spaces/punctuation that preceded it stay with the Hebrew side:
      // split them off before flushing.
      const trailing = current.match(/[\s.]+$/)?.[0] ?? '';
      if (trailing) {
        const core = current.slice(0, current.length - trailing.length);
        if (core) parts.push({ text: core, math: HAS_FORMULA_MARK.test(core) });
        current = trailing + ch;
      } else {
        flush();
        current = ch;
      }
      currentMath = false;
    } else {
      current += ch;
    }
  }
  flush();

  // Demote math runs without any digit/variable and trim run edges:
  // leading/trailing spaces of a math run belong to the plain text.
  const cleaned: { text: string; math: boolean }[] = [];
  for (const part of parts) {
    if (!part.math) {
      cleaned.push(part);
      continue;
    }
    const lead = part.text.match(/^\s+/)?.[0] ?? '';
    const trail = part.text.match(/\s+$/)?.[0] ?? '';
    if (lead) cleaned.push({ text: lead, math: false });
    const core = part.text.slice(lead.length, part.text.length - trail.length);
    if (core) cleaned.push({ text: core, math: HAS_FORMULA_MARK.test(core) });
    if (trail) cleaned.push({ text: trail, math: false });
  }

  const merged: { text: string; math: boolean }[] = [];
  for (const part of cleaned) {
    const last = merged[merged.length - 1];
    if (last && last.math === part.math) last.text += part.text;
    else merged.push({ ...part });
  }
  return merged;
}

/**
 * Render Hebrew text with every math run isolated LTR (the <bdi>
 * element plus dir=ltr isolates it, so the run keeps its written
 * order in every browser). With `block`, a full arithmetic expression
 * (operator + equals/placeholder present) is additionally placed on
 * its own line below the Hebrew sentence (§50.2).
 */
export default function MathText({
  text,
  block = false,
}: {
  text: string;
  block?: boolean;
}): ReactNode {
  const runs = splitMathRuns(text);
  if (runs.length === 1 && !runs[0].math) return text;
  const isExpression = (t: string) =>
    /[+\-−×÷=]/.test(t) && (/=/.test(t) || /□/.test(t) || /[+\-−×÷]/.test(t));
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length; i += 1) {
    const run = runs[i];
    if (!run.math) {
      out.push(<span key={i}>{run.text}</span>);
      continue;
    }
    if (block && isExpression(run.text)) {
      // A trailing '?' belongs to this expression, not to a new line
      // below the block.
      const next = runs[i + 1];
      const tail =
        next && !next.math && /^[\s?]*$/.test(next.text) && next.text.includes('?')
          ? next.text.replace(/\s+/g, '')
          : '';
      if (tail) i += 1;
      out.push(
        <span key={i} className="math-block">
          <bdi dir="ltr" className="math-run">
            {run.text}
            {tail}
          </bdi>
        </span>,
      );
    } else {
      out.push(
        <bdi key={i} dir="ltr" className="math-run">
          {run.text}
        </bdi>,
      );
    }
  }
  return <>{out}</>;
}
