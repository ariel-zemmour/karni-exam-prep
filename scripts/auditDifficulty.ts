import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { difficultySwaps, passageById, questions, quizzes } from '../src/data/content';
import { buildDifficultyReport } from '../src/lib/difficulty';
import type { DifficultyLevel } from '../src/config/difficulty';
import type { Quiz } from '../src/types';

/** Sheets 1–6 target level 1, 7–12 level 2, 13–18 level 3 (original authoring). */
function targetLevelFor(quiz: Quiz): DifficultyLevel | undefined {
  const match = quiz.id.match(/^sheet-combined-(\d+)$/);
  if (!match) return undefined;
  const n = Number(match[1]);
  return (n <= 6 ? 1 : n <= 12 ? 2 : 3) as DifficultyLevel;
}

const report = buildDifficultyReport({
  questions,
  quizzes,
  swaps: difficultySwaps,
  passageById,
  targetLevelFor,
});

const outPath = join(process.cwd(), 'reports', 'difficulty-audit.md');
writeFileSync(outPath, report, 'utf8');
console.log(`Wrote ${outPath} (${difficultySwaps.length} swaps)`);
