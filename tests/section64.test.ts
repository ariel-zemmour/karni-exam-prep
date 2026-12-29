import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('§64 evidence artifacts', () => {
  it('reports/runs holds raw outputs for all four suites', () => {
    const dir = join(process.cwd(), 'reports', 'runs');
    expect(existsSync(dir)).toBe(true);
    const files = readdirSync(dir).filter((f) => f.endsWith('.txt'));
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const suffix of ['-unit.txt', '-e2e-local.txt', '-e2e-prod.txt', '-smoke.txt']) {
      expect(files.some((f) => f.endsWith(suffix))).toBe(true);
    }
  });

  it('test-run.md names every skipped test with its reason and links raw files', () => {
    const text = readFileSync(join(process.cwd(), 'reports', 'test-run.md'), 'utf8');
    expect(text).toContain('15 skipped');
    expect(text).toContain('35 passed');
    expect(text).toContain('reports/runs/');
    expect(text).toContain('prod §62: Gifted view shows real exams');
    expect(text).toContain('production-only');
  });

  it('originality-sample.md lists 10 items with nearest reference and reason', () => {
    const text = readFileSync(join(process.cwd(), 'reports', 'originality-sample.md'), 'utf8');
    const items = text.match(/^\d+\. \*\*q-\d+/gm) ?? [];
    expect(items.length).toBeGreaterThanOrEqual(10);
    expect(text).toContain('Original:');
  });

  it('deployment.md records the canonical-address decision state', () => {
    const text = readFileSync(join(process.cwd(), 'reports', 'deployment.md'), 'utf8');
    expect(text).toContain('karni5.vercel.app');
    expect(text).toContain('no domain change was made');
  });
});
