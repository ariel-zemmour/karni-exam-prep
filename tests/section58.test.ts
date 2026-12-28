import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('§58 verification artifacts', () => {
  it('reports/test-run.md lists every test file with its set and totals 232', () => {
    const text = readFileSync(join(process.cwd(), 'reports', 'test-run.md'), 'utf8');
    expect(text).toContain('tests/section57.test.ts');
    expect(text).toContain('tests/section56.test.ts');
    expect(text).toContain('232');
    expect(text).toContain('Gifted-set item coverage');
    // Every unit test file on disk is listed.
    const expected = [
      'ages31', 'api', 'auditVerdicts', 'auth', 'content', 'difficulty',
      'examDifficulty48', 'examPause', 'explanation', 'finalLetters',
      'games', 'gamesFlow', 'i18n', 'mathText', 'narration', 'narrator',
      'reviewLock', 'scoring', 'scratchLayout49', 'scratchPad',
      'section51', 'section52', 'section53', 'section54', 'section55',
      'section56', 'section57', 'settings', 'sidebar', 'siteTour',
      'solvers', 'storage', 'videoTimeline',
    ];
    for (const name of expected) {
      expect(text).toContain(`tests/${name}.test.ts`);
    }
  });

  it('the chapter map is marked provisional everywhere it is listed (§58.4)', () => {
    const marker = 'זמני, ממתין לאישור מהמכון';
    for (const file of [
      'src/config/gifted.ts',
      'reports/content-review.md',
      'reports/test-run.md',
      'README.md',
    ]) {
      const text = readFileSync(join(process.cwd(), file), 'utf8');
      expect(text).toContain(marker);
    }
  });

  it('reports/deployment.md records the §57 deployment and visibility verdict', () => {
    const text = readFileSync(join(process.cwd(), 'reports', 'deployment.md'), 'utf8');
    expect(text).toContain('dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC');
    expect(text).toContain('User-visible text changed by §57: NONE');
  });

  it('§59: test-run is a per-suite table and the four map probes are labeled', () => {
    const run = readFileSync(join(process.cwd(), 'reports', 'test-run.md'), 'utf8');
    expect(run).toContain('| Suite | Tests | Passed | Skipped | Reads from |');
    expect(run).toContain('Count change 232 → 236');
    const s57 = readFileSync(join(process.cwd(), 'tests', 'section57.test.ts'), 'utf8');
    const probes = s57.match(/checks provisional map:/g) ?? [];
    expect(probes.length).toBe(4);
    expect(existsSync(join(process.cwd(), 'reports', 'screenshots'))).toBe(true);
  });

  it('reports/bugs.md records the §58.1 count trace', () => {
    expect(existsSync(join(process.cwd(), 'reports', 'bugs.md'))).toBe(true);
    const text = readFileSync(join(process.cwd(), 'reports', 'bugs.md'), 'utf8');
    expect(text).toContain('§58.1');
    expect(text).toContain('capability');
  });
});
