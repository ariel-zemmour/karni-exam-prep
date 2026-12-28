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
import { isGiftedVideo } from '../src/lib/siteTrack';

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
  // §55 supersedes §54.1/§54.2 (see tests/section55.test.ts): in the
  // default Karni view the home shows the middle heading and the switch
  // box, and NO process section.
  it('default Karni view: middle heading, one switch box, no process section', () => {
    render(React.createElement(HomePage));
    const h1 = container.querySelector('h1');
    expect(h1?.textContent).toBe('מתכוננים למבחני המחוננים');
    const boxes = container.querySelectorAll('.track-switch-box');
    expect(boxes.length).toBe(1);
    expect(boxes[0]?.textContent).toContain('אתם מתכוננים למבחן המחוננים? לחצו כאן');
    const btn = findButton('לחצו כאן');
    expect(btn).toBeTruthy();
    expect(btn?.getAttribute('aria-label')).toBe('אתם מתכוננים למבחן המחוננים? לחצו כאן');
    expect(container.querySelector('.process-section')).toBeNull();
    expect(container.textContent).not.toContain('האתר מיועד לתלמידים שמתקבלים');
  });

  it('defaults to the Karni view; the box button switches karni.v1.settings.track both ways', () => {
    expect(getSiteTrack()).toBe('general');
    render(React.createElement(HomePage));
    click(findButton('לחצו כאן'));
    expect(getSiteTrack()).toBe('lev');
    expect(localStorage.getItem('karni.v1.settings.track')).toBe('"lev"');
    click(findButton('לחצו כאן'));
    expect(getSiteTrack()).toBe('general');
    expect(localStorage.getItem('karni.v1.settings.track')).toBe('"general"');
  });
});

describe('§54.3/§54.4 Lev track content', () => {
  // §56 supersedes §54.4: the Gifted set is empty until the owner
  // provides the chapter list (see tests/section56.test.ts).
  it('Gifted set is empty; Karni titles still exist unchanged', () => {
    expect(quizzes.filter((q) => q.contentTrack === 'gifted')).toEqual([]);
    expect(videos.filter((v) => v.contentTrack === 'gifted')).toEqual([]);
    expect(quizzes.some((q) => q.contentTrack === 'karni')).toBe(true);
  });

  it('Gifted view exams page shows only the empty state; general mode restores without deleting', () => {
    setSiteTrack('lev');
    render(React.createElement(ExamsListPage));
    expect(container.textContent).toContain('התוכן יתווסף בקרוב.');
    expect(container.textContent).not.toContain('מבחן מחוננים 1');

    const totalExamsBefore = quizzes.filter((q) => q.kind === 'exam').length;
    act(() => setSiteTrack('general'));
    expect(quizzes.filter((q) => q.kind === 'exam').length).toBe(totalExamsBefore);
    expect(quizzes.some((q) => q.title.includes('מבחן קריאה'))).toBe(true);
  });

  it('Gifted view videos page shows no Karni video; general mode shows all', () => {
    setSiteTrack('lev');
    render(React.createElement(VideosListPage));
    expect(container.querySelectorAll('.video-card').length).toBe(
      videos.filter(isGiftedVideo).length,
    );
    expect(container.textContent).toContain('התוכן יתווסף בקרוב.');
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
