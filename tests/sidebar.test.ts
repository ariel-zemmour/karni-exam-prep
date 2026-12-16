import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');

function blockAfter(marker: string, fromIndex = 0): string {
  const at = css.indexOf(marker, fromIndex);
  if (at < 0) return '';
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  return close > open ? css.slice(open + 1, close) : '';
}

describe('§24 sidebar physical right positioning', () => {
  it('desktop sidebar is fixed to the right with a matching content margin', () => {
    const sidebar = blockAfter('.sidebar {');
    expect(sidebar).toContain('right: 0');
    expect(sidebar).not.toContain('left: 0');
    const main = blockAfter('.main-column {');
    expect(main).toContain('margin-right: var(--sidebar-width)');
  });

  it('mobile drawer slides in from the right edge', () => {
    const mobileAt = css.indexOf('@media (max-width: 899px)');
    const sidebar = blockAfter('.sidebar {', mobileAt);
    expect(sidebar).toContain('right: 0');
    expect(sidebar).toContain('translateX(105%)');
    const main = blockAfter('.main-column {', mobileAt);
    expect(main).toContain('margin-right: 0');
  });

  it('profile circle is pushed to the physical top-left', () => {
    const profile = blockAfter('.topbar-profile {');
    expect(profile).toContain('margin-right: auto');
    expect(profile).not.toContain('margin-left: auto');
  });

  it('print hides the sidebar', () => {
    const printAt = css.indexOf('@media print');
    const segment = css.slice(printAt, printAt + 800);
    expect(segment).toContain('.sidebar');
    expect(segment).toContain('display: none');
  });
});
