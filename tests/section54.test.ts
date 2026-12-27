// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import HomePage from '../src/pages/HomePage';
import ExamsListPage from '../src/pages/ExamsListPage';
import VideosListPage from '../src/pages/VideosListPage';
import ReportsGuidePage from '../src/pages/ReportsGuidePage';
import QuestionCard from '../src/components/QuestionCard';
import { SITE_NAME } from '../src/config/site';
import { examConfig } from '../src/config/exam';
import { getQuizQuestions, passageById, questionById, quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';
import { getSiteTrack, setSiteTrack } from '../src/lib/storage';
import { isLevVideo, quizArea } from '../src/lib/siteTrack';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let container: HTMLDivElement;
let root: Root;

function installStorageStub() {
  const store = new Map<string, string>();
  const stub = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: stub,
    configurable: true,
  });
}

beforeEach(() => {
  installStorageStub();
  window.scrollTo = vi.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(element: React.ReactElement) {
  act(() => {
    root.render(React.createElement(MemoryRouter, null, element));
  });
}

function findButton(textIncludes: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').includes(textIncludes),
  ) as HTMLButtonElement | undefined;
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

describe('§54.1 site name', () => {
  it('SITE_NAME and examConfig.siteName are מבחני המחוננים', () => {
    expect(SITE_NAME).toBe('מבחני המחוננים');
    expect(examConfig.siteName).toBe('מבחני המחוננים');
  });
});

describe('§54.1/§54.2 home page greeting, subtitle, switch and process', () => {
  it('shows the exact greeting, subtitle, switch buttons and three process steps without a success rate', () => {
    render(React.createElement(HomePage));
    const h1 = container.querySelector('h1');
    expect(h1?.textContent).toBe('אתם מתכוננים למבחן המחוננים');
    expect(container.textContent).toContain(
      'האתר מיועד לתלמידים שמתקבלים לחטיבה של מכון לב לכיתות ז׳-ח׳.',
    );
    expect(findButton('מבחני המחוננים: לחצו כאן')).toBeTruthy();
    expect(findButton('חזרה לדף הכללי')).toBeTruthy();

    const process = container.querySelector('.process-section');
    expect(process?.querySelector('h2')?.textContent).toBe('איך מתקבלים?');
    const steps = process?.querySelectorAll('ol li');
    expect(steps?.length).toBe(3);
    expect(steps?.[0]?.textContent).toContain('איסוף הנתונים');
    expect(steps?.[1]?.textContent).toContain('בחירת הנבחרים לראיון');
    expect(steps?.[2]?.textContent).toContain('ראיון ותוצאה סופית');
    expect(process?.textContent).toContain('הכנה לא מבטיחה קבלה. זה תרגול בלבד.');
    expect(process?.textContent).not.toContain('%');
  });

  it('defaults to the Lev track; buttons switch karni.v1.settings.track both ways', () => {
    expect(getSiteTrack()).toBe('lev');
    render(React.createElement(HomePage));
    click(findButton('חזרה לדף הכללי'));
    expect(getSiteTrack()).toBe('general');
    expect(localStorage.getItem('karni.v1.settings.track')).toBe('"general"');
    click(findButton('מבחני המחוננים: לחצו כאן'));
    expect(getSiteTrack()).toBe('lev');
    expect(localStorage.getItem('karni.v1.settings.track')).toBe('"lev"');
  });
});

describe('§54.3/§54.4 Lev track content', () => {
  it('gifted library has at least 15 sheets and 3 exams of exactly 100 questions', () => {
    const gifted = quizzes.filter((q) => q.track === 'gifted');
    expect(gifted.filter((q) => q.kind === 'review').length).toBeGreaterThanOrEqual(15);
    const exams = gifted.filter((q) => q.kind === 'exam');
    expect(exams.length).toBeGreaterThanOrEqual(3);
    for (const exam of exams) {
      expect(exam.questionIds.length).toBe(100);
      expect(exam.title).not.toContain('קרני');
    }
    expect(quizArea(exams[0] as never)).toBe('gifted');
    expect(quizzes.some((q) => q.track === 'reports')).toBe(true);
  });

  it('Lev mode exams page groups the three areas; general mode restores without deleting', () => {
    setSiteTrack('lev');
    render(React.createElement(ExamsListPage));
    expect(container.textContent).toContain('מבחן מחוננים 1');
    const headings = [...container.querySelectorAll('h2.section-title')].map(
      (h) => h.textContent,
    );
    expect(headings).toContain('מבחן קרני');
    expect(headings).toContain('מבחן מחוננים');

    const totalExamsBefore = quizzes.filter((q) => q.kind === 'exam').length;
    act(() => setSiteTrack('general'));
    expect(container.textContent).toContain('מבחן מחוננים 1');
    expect(quizzes.filter((q) => q.kind === 'exam').length).toBe(totalExamsBefore);
  });

  it('Lev mode videos page hides stage-a videos; general mode shows all', () => {
    setSiteTrack('lev');
    render(React.createElement(VideosListPage));
    const levCount = container.querySelectorAll('.video-card').length;
    expect(levCount).toBe(videos.filter(isLevVideo).length);
    expect(levCount).toBeLessThan(videos.length);
    act(() => root.unmount());
    root = createRoot(container);
    act(() => setSiteTrack('general'));
    render(React.createElement(VideosListPage));
    expect(container.querySelectorAll('.video-card').length).toBe(videos.length);
  });

  it('reports guide page shows the guide sections and the practice link', () => {
    render(React.createElement(ReportsGuidePage));
    expect(container.querySelector('h1')?.textContent).toBe('תעודות כיתה ה׳ וו׳');
    expect(container.textContent).toContain('הציונים לפי מקצוע');
    const link = [...container.querySelectorAll('a')].find((a) =>
      (a.getAttribute('href') ?? '').includes('/review/sheet-reports-1/computer'),
    );
    expect(link).toBeTruthy();
  });
});

describe('owner report regression: sheet-combined-3 Q9 (q-639, 99 + 67 = 166)', () => {
  it('marks ד (166) correct and א (241) wrong when א is the stored selection', () => {
    const q = questionById.get('q-639');
    expect(q).toBeTruthy();
    expect(q!.options[q!.correctIndex]?.text).toBe('166');
    expect(q!.options.map((o) => o.text)).toEqual(['241', '156', '176', '166']);
    void passageById;
    act(() => {
      root.render(
        React.createElement(QuestionCard, {
          question: q!,
          number: 9,
          selected: 0,
          onSelect: () => undefined,
          locked: true,
        }),
      );
    });
    const cards = container.querySelectorAll('.option-card');
    expect(cards[0]?.className).toContain('is-wrong');
    expect(cards[3]?.className).toContain('is-correct');
    expect(cards[3]?.className).not.toContain('is-wrong');
  });

  it('the passage numbers give 166, not the total budget 241', () => {
    const q = questionById.get('q-639');
    const passage = passageById.get(q!.passageId ?? '');
    expect(passage?.text).toContain('99');
    expect(passage?.text).toContain('67');
    expect(passage?.text).toContain('241');
    expect(99 + 67).toBe(166);
    void getQuizQuestions;
  });
});
