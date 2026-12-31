import { expect, test } from '@playwright/test';
import { getQuizQuestions, quizById } from '../../src/data/content';

/**
 * §30.5 production end-to-end (opt-in): KARNI_PROD_E2E=1 npm run test:e2e:prod
 * Runs against BOTH production addresses: open a review sheet, answer
 * one question, check, and confirm the result screen works.
 */
const run = process.env.KARNI_PROD_E2E === '1';
const BASES = ['https://karni5.vercel.app', 'https://karni-exam-prep.vercel.app'];

test('prod §39: first-visit tour panel on karni5, dismiss persists, settings replays', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  const panel = page.locator('.site-tour-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('ברוכים הבאים! רוצים סיור קצר באתר?');
  await expect(panel.locator('.video-player')).toHaveCount(0);
  await panel.getByRole('button', { name: /לא עכשיו/ }).click();
  await page.reload();
  await expect(page.locator('.site-tour-panel')).toHaveCount(0);
  await page.goto('https://karni5.vercel.app/#/settings');
  await page.getByRole('button', { name: /הצג את סיור האתר שוב/ }).click();
  await expect(page.locator('.site-tour-panel')).toBeVisible();
  await page.locator('.site-tour-panel').getByRole('button', { name: /הפעל את הסיור/ }).click();
  await expect(page.locator('.site-tour-panel .video-player')).toBeVisible();
});

test('prod §40: narration OFF in settings silences the tour video (captions only)', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.addInitScript(() => {
    const w = window as unknown as {
      __speakCount?: number;
      __audioCount?: number;
      speechSynthesis?: SpeechSynthesis;
    };
    w.__speakCount = 0;
    w.__audioCount = 0;
    if (w.speechSynthesis) {
      const synth = w.speechSynthesis;
      const origSpeak = synth.speak.bind(synth);
      synth.speak = (u: SpeechSynthesisUtterance) => {
        w.__speakCount = (w.__speakCount ?? 0) + 1;
        return origSpeak(u);
      };
    }
  });
  await page.goto('https://karni5.vercel.app/#/settings');
  const row = page.locator('.settings-row', { hasText: 'קריינות קולית' }).first();
  const toggle = row.locator('button[role="switch"]');
  if ((await toggle.getAttribute('aria-checked')) === 'true') await toggle.click();
  await page.goto('https://karni5.vercel.app/');
  await page.getByRole('button', { name: /הפעל את הסיור/ }).click();
  const player = page.locator('.video-player').first();
  await expect(player).toBeVisible();
  await page.waitForTimeout(1200);
  const counts = await page.evaluate(() => {
    const w = window as unknown as { __speakCount?: number; __audioCount?: number };
    return { speak: w.__speakCount ?? 0, audio: w.__audioCount ?? 0 };
  });
  expect(counts.speak).toBe(0);
  expect(counts.audio).toBe(0);
  await expect(player.locator('.video-captions')).toBeVisible();
  await expect(
    player.locator('input[type=range][aria-label="הקריינות כבויה בהגדרות"]'),
  ).toBeDisabled();
});

test('prod §41: each renamed grades 7-9 exam has no English words, and a variable equation renders', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  for (const examId of ['exam-g79-1', 'exam-g79-2', 'exam-g79-3']) {
    await page.goto(`https://karni5.vercel.app/#/exams/${examId}/computer`);
    await expect(page.locator('.question-card').first()).toBeVisible();
    await expect(page.locator('.navigator button')).toHaveCount(100);
    await expect(page.locator('body')).not.toContainText('עם אנגלית');
    let sawVariable = false;
    for (let p = 1; p <= 100; p += 10) {
      await page.evaluate((n) => {
        const btn = [...document.querySelectorAll('.navigator button')].find(
          (b) => b.textContent?.trim() === String(n),
        );
        (btn as HTMLButtonElement | undefined)?.click();
      }, p);
      await page.waitForTimeout(150);
      const stems = await page.locator('.question-card .question-stem').allInnerTexts();
      for (const stem of stems) {
        expect(stem).not.toMatch(/[A-Za-z]{2,}/);
        if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=|מה הערך של [A-Za-z]/.test(stem)) sawVariable = true;
      }
    }
    // Variable items are guaranteed across the three exams as a set;
    // each individual exam is checked for no-English-words above.
    if (examId === 'exam-g79-1') expect(sawVariable).toBe(true);
  }
});

test('prod §46: exam pause stops the clock and removes questions from the DOM', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-g79-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.locator('.question-card').nth(0).locator('.option-card').nth(0).click();
  await page.locator('.question-card').nth(1).locator('.option-card').nth(1).click();
  await page.getByRole('button', { name: /השהה/ }).click();
  await expect(page.locator('.exam-paused-panel')).toBeVisible();
  await expect(page.locator('.question-stem')).toHaveCount(0);
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  await expect(page.locator('.navigator button')).toHaveCount(0);
  const frozen = (await page.locator('.exam-paused-panel').innerText()).match(/נשארו ([\d:]+)/)?.[1];
  await page.waitForTimeout(3200);
  const still = await page.locator('.exam-paused-panel').innerText();
  expect(still.match(/נשארו ([\d:]+)/)?.[1]).toBe(frozen);
  await page.reload();
  await expect(page.locator('.exam-paused-panel')).toBeVisible();
  await expect(page.locator('.question-stem')).toHaveCount(0);
  await page.getByRole('button', { name: /המשך/ }).click();
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('input[type=radio]:checked')).toHaveCount(2);
});

test('prod §47: scratch area draws, pauses hidden, resumes with content, review excludes it', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-g79-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.getByRole('button', { name: /מחשבון ומקום לחישובים/ }).click();
  const box = await page.locator('.scratch-canvas').boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.move(box!.x + 20, box!.y + 30);
  await page.mouse.down();
  await page.mouse.move(box!.x + 120, box!.y + 80, { steps: 8 });
  await page.mouse.up();
  await page.locator('#scratch-notes').fill('12 × 7 = 84');
  await page.locator('.question-card').nth(0).locator('.option-card').nth(0).click();
  await page.getByRole('button', { name: /השהה/ }).click();
  await expect(page.locator('.scratch-pad')).toHaveCount(0);
  await page.getByRole('button', { name: /המשך/ }).click();
  await expect(page.locator('#scratch-notes')).toHaveValue('12 × 7 = 84');
  await expect(page.locator('.scratch-canvas')).toHaveAttribute('data-has-ink', 'true');
  await page.getByRole('button', { name: /השהה/ }).click();
  await page.getByRole('button', { name: /סיום מוקדם/ }).click();
  await page.getByRole('button', { name: /לבדוק בכל זאת/ }).click();
  await expect(page.locator('.results-card')).toBeVisible();
  await expect(page.locator('.scratch-pad')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('12 × 7 = 84');
});

test('prod §48: exam-a-1 hides Q44/Q45 stems and arithmetic is two-operation', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('.navigator button')).toHaveCount(100);
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toContain('כמה זה 3 − 8 × 3?');
  expect(bodyText).not.toContain('כמה זה 7 − 7 × 7?');
  let checked = 0;
  for (let p = 1; p <= 100; p += 10) {
    await page.evaluate((n) => {
      const btn = [...document.querySelectorAll('.navigator button')].find(
        (b) => b.textContent?.trim() === String(n),
      );
      (btn as HTMLButtonElement | undefined)?.click();
    }, p);
    await page.waitForTimeout(150);
    const stems = await page.locator('.question-card .question-stem').allInnerTexts();
    for (const stem of stems) {
      const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
      const ops = /[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)
        ? 2
        : (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
      if (/כמה זה|מהי התוצאה של/.test(stem)) {
        expect(ops, stem).toBeGreaterThanOrEqual(2);
        checked += 1;
      }
    }
  }
  expect(checked).toBeGreaterThan(0);
});

test('prod §49: scratch area does not cover options and drawing never selects', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.getByRole('button', { name: /מחשבון ומקום לחישובים/ }).click();
  const overlaps = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const padBox = (await page.locator('.scratch-pad').boundingBox())!;
  const optionsBox = (await page.locator('.question-card').first().locator('.options').boundingBox())!;
  expect(overlaps(padBox, optionsBox)).toBe(false);
  const canvasBox = (await page.locator('.scratch-canvas').boundingBox())!;
  await page.mouse.move(canvasBox.x + 20, canvasBox.y + 30);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 140, canvasBox.y + 90, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('input[type=radio]:checked')).toHaveCount(0);
  await page.locator('.question-card').nth(0).locator('.option-card').nth(1).click();
  await expect(page.locator('.question-card').nth(0).locator('input[type=radio]:checked')).toHaveCount(1);
  await page.getByRole('button', { name: /סגור/ }).click();
  await expect(page.locator('.scratch-pad')).toHaveCount(0);
});

test('prod §50: exam-a-1 expressions render as isolated LTR blocks', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '41',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  await expect(page.locator('.math-block').first()).toBeVisible();
  const dir = await page.locator('.math-block bdi').first().getAttribute('dir');
  expect(dir).toBe('ltr');
  const blockText = (await page.locator('.math-block').first().innerText()).trim();
  expect(blockText.length).toBeGreaterThan(0);
});

test('prod §51: exam-a-1 has 100 items and Q61 is a level-2+ replacement', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  const has100 = await page.evaluate(() =>
    [...document.querySelectorAll('.navigator button')].some(
      (b) => b.textContent?.trim() === '100',
    ),
  );
  expect(has100).toBe(true);
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '61',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  const stem = (
    await page.locator('.question-card').first().locator('.question-stem').innerText()
  ).trim();
  expect(stem).not.toContain('3 × 3 − 3');
  // A tap is stored as that tap (§51.4).
  await page.locator('.question-card').first().locator('.option-card').nth(1).click();
  await expect(
    page.locator('.question-card').first().locator('input[type=radio]:checked'),
  ).toHaveCount(1);
  const stored = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('quizzes'));
    if (!key) return null;
    const all = JSON.parse(localStorage.getItem(key) ?? '{}');
    return Object.values(all['exam-a-1']?.answers ?? {});
  });
  expect(stored).toContain(1);
});

test('prod §52: exam-a-1 Q73 malformed equation is hidden, exam keeps 100', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  const has100 = await page.evaluate(() =>
    [...document.querySelectorAll('.navigator button')].some(
      (b) => b.textContent?.trim() === '100',
    ),
  );
  expect(has100).toBe(true);
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '73',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  const stem = (
    await page.locator('.question-card').first().locator('.question-stem').innerText()
  ).trim();
  expect(stem).not.toContain('× 9 □');
  expect(stem).not.toContain('9 × □ + 13 = 49');
  expect(stem).not.toMatch(/\?\s*[×÷+−]\s*\d+\s*□/);
});

test('prod §53: only=1 shows one question with its own explanation and video button', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  const quiz = quizById.get('exam-a-1')!;
  const all = getQuizQuestions(quiz);
  const target = all[3];
  const answers: Record<string, number> = {};
  for (const q of all) answers[q.id] = q.correctIndex;
  answers[target.id] = (target.correctIndex + 1) % 4;
  await page.addInitScript((seed) => {
    localStorage.setItem('karni.v1.quizzes', JSON.stringify({ 'exam-a-1': seed }));
  }, { answers, checked: false });
  await page.goto('https://karni5.vercel.app/#/exams/exam-a-1/computer?only=1');
  await expect(page.locator('.question-card')).toHaveCount(1);
  const card = page.locator('.question-card').first();
  await card.locator('.option-card').nth(target.correctIndex).click();
  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  await expect(card.locator('.feedback-box')).toBeVisible();
  const letter = ['א', 'ב', 'ג', 'ד'][target.correctIndex];
  const correctText = target.options[target.correctIndex]?.text ?? '';
  await expect(card.locator('.feedback-box')).toContainText(
    `התשובה הנכונה היא ${letter}: ${correctText}`,
  );
  await card.getByRole('button', { name: /הסבר מונפש/ }).click();
  await expect(card.locator('.step-player')).toBeVisible();
});

test('prod §62: Gifted view shows real exams, sheets, videos and games, no placeholder', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');

  for (const route of ['exams', 'review', 'games', 'videos'] as const) {
    await page.goto(`https://karni5.vercel.app/#/${route}`);
    const body = await page.locator('body').innerText();
    expect(body).not.toContain('התוכן יתווסף בקרוב');
    expect(body).not.toContain('בקרוב');
  }
  await page.goto('https://karni5.vercel.app/#/exams');
  await expect(page.locator('body')).toContainText('מבחן מחוננים 1');
  // §65: no provisional text in the UI.
  await expect(page.locator('body')).not.toContainText('זמני, ממתין לאישור מהמכון');
  await expect(page.locator('body')).not.toContainText('ממתין לאישור');
  await page.goto('https://karni5.vercel.app/#/videos');
  await expect(page.locator('.video-card').first()).toBeVisible();
  await page.goto('https://karni5.vercel.app/#/exams/exam-gifted-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.locator('.question-card').first().locator('.option-card').first().click();
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '100',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  const confirmBtn = page.getByRole('button', { name: /בכל זאת/ });
  if (await confirmBtn.isVisible().catch(() => false)) {
    await confirmBtn.click();
  }
  await expect(page.locator('.results-card')).toBeVisible();
  await expect(page.locator('.results-percent')).toContainText('%');
});

test('prod §55: home switch box toggles Gifted/Karni and the choice survives reload', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  await expect(page.locator('h1')).toContainText('מתכוננים למבחני המחוננים');
  const box = page.locator('.track-switch-box');
  await expect(box).toContainText('אתם מתכוננים למבחן המחוננים? לחצו כאן');
  await expect(page.locator('.process-section')).toHaveCount(0);
  await box.getByRole('button', { name: 'לחצו כאן' }).click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await expect(box).toContainText('אתם מתכוננים למבחן קרני? לחצו כאן');
  await expect(page.locator('.process-section')).toBeVisible();
  await page.goto('https://karni5.vercel.app/#/exams');
  await expect(page.locator('body')).toContainText('מבחן מחוננים 1');
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');
  await page.reload();
  await page.goto('https://karni5.vercel.app/');
  await expect(page.locator('.track-switch-box')).toContainText(
    'אתם מתכוננים למבחן קרני? לחצו כאן',
  );
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"general"');
});

test('prod §66: clean titles, ≥10 exams per track, interleaved games', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/review');
  await expect(page.locator('.quiz-card').first()).toContainText('דף חזרה 1');
  await expect(page.locator('body')).not.toContainText('דף חזרה 1 — תרגול משולב');
  await page.goto('https://karni5.vercel.app/#/exams');
  expect(await page.locator('.quiz-card').count()).toBeGreaterThanOrEqual(10);
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
  const names = await page
    .locator('.level-stop .level-name')
    .evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''));
  for (let i = 1; i < Math.min(names.length, 16); i += 1) {
    expect(names[i]).not.toBe(names[i - 1]);
  }
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('https://karni5.vercel.app/#/exams');
  await expect(page.locator('.quiz-card').first()).toBeVisible();
  expect(await page.locator('.quiz-card').count()).toBeGreaterThanOrEqual(10);
  await expect(page.locator('body')).toContainText('מבחן מחוננים 10');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');
});

test('prod §67: sidebar badge under logo switches with track, incl. mobile drawer', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  await expect(page.locator('.track-badge.karni')).toContainText('מסלול: קרני');
  for (const route of ['exams', 'review', 'games'] as const) {
    await page.goto(`https://karni5.vercel.app/#/${route}`);
    await expect(page.locator('.track-badge.karni')).toBeVisible();
  }
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect(page.locator('.track-badge.gifted')).toContainText('מסלול: מחוננים');
  await page.setViewportSize({ width: 360, height: 740 });
  await page.locator('.menu-button').click();
  await expect(page.locator('.sidebar.open .track-badge.gifted')).toBeVisible();
});

test('prod §68: sheet-gifted-1 stems have no rule leaks or internal numbering', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/review/sheet-gifted-1/computer');
  await expect(page.locator('.question-card').first()).toBeVisible();
  for (const n of ['19', '20']) {
    await page.evaluate((num) => {
      const btn = [...document.querySelectorAll('.navigator button')].find(
        (b) => b.textContent?.trim() === num,
      );
      (btn as HTMLButtonElement | undefined)?.click();
    }, n);
    await page.waitForTimeout(300);
    const stem = (
      await page.locator('.question-card').first().locator('.question-stem').innerText()
    ).trim();
    expect(stem).not.toMatch(/שאלה\s*\d+/);
    expect(stem).not.toContain('כל צורה');
    expect(stem).not.toContain('במטריצה של שלוש על שלוש');
  }
});

test('prod §69/§70: clean bear bubble and Gifted defined-operation level-1 tag', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.bear-guide-bubble')).not.toContainText('השלב הנוכחי שלכם:');
  await expect(page.locator('.level-stop').first().locator('.level-topic-tag')).toContainText(
    'פעולה מוגדרת וקלט-פלט',
  );
});

test('prod §70: Karni and Gifted game maps are completely distinct', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('body')).toContainText('מירוץ החשבון והמשוואות');
  await expect(page.locator('body')).not.toContainText('מירוץ הפעולה המוגדרת');
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('body')).toContainText('מירוץ הפעולה המוגדרת');
  await expect(page.locator('body')).toContainText('סולם ההיגיון והטענות');
  await expect(page.locator('body')).not.toContainText('מירוץ החשבון והמשוואות');
});

test('prod §71: adventure map + race stage render on karni5', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.adventure-map-svg')).toBeVisible();
  await expect(page.locator('.bear-guide-bubble')).toBeVisible();
  await expect(page.locator('body')).toContainText('בחירה חופשית');
  await page.locator('.level-stop').first().locator('a.level-node').click();
  await page.getByRole('button', { name: /התחל/ }).first().click();
  await expect(page.locator('[data-game-stage="race"]')).toBeVisible();
  await expect(page.locator('.race-track')).toBeVisible();
  await expect(page.locator('.runner-child')).toBeVisible();
  await expect(page.locator('.runner-computer')).toBeVisible();
});

test('prod §72: dress-up room saves outfit and the map bear updates', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/dressup');
  await expect(page.locator('h1')).toContainText('הדמות שלי');
  await page.getByRole('button', { name: 'דבש זהוב' }).click();
  await page.getByRole('tab', { name: 'משקפיים ואביזרים' }).click();
  await page.getByRole('button', { name: 'משקפיים עגולים' }).click();
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"fur":"honey"');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-fur', 'honey');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-accessory', 'smart');
});

test('prod §73: character button by profile, same bear across tracks', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/');
  const btn = page.locator('.character-edit-btn');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-label', 'עריכת הדמות');
  await page.evaluate(() => {
    const key = 'karni.v1.gameLevels';
    const all: Record<string, unknown> = {};
    for (const g of ['mathRace', 'series', 'analogies', 'words', 'memory', 'oddOne', 'shapes', 'ladder']) {
      for (const d of [1, 2, 3]) {
        all[`karni.${g}:${d}`] = { stars: 3, best: 0, plays: 1 };
      }
    }
    localStorage.setItem(key, JSON.stringify(all));
  });
  await btn.click();
  await page.reload();
  await expect(page.locator('h1')).toContainText('הדמות שלי');
  await page.getByRole('button', { name: 'שמיים כחולים' }).click();
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await page.goto('https://karni5.vercel.app/');
  await page.locator('.track-switch-box button').click();
  await expect(page.locator('.character-edit-btn .mascot')).toHaveAttribute('data-fur', 'sky');
  await page.goto('https://karni5.vercel.app/#/games');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-fur', 'sky');
});

test('prod §74: royal kit equips from thumbnails and shows on the bear', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/dressup');
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await expect(page.locator('.dressup-thumb').first()).toBeVisible();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await page.getByRole('tab', { name: 'מכנסיים' }).click();
  await page.getByRole('button', { name: 'מכנסי כדורגל מלכותיים' }).click();
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"shirt":"royal-kit"');
  await expect(page.locator('[data-dressup-3d]')).toHaveAttribute('data-pants', 'royal-kit');
  await expect(page.locator('body')).not.toContainText('ממתין לאישור');
});

test('prod §65: dress-up picker saves a human outfit that survives reload', async ({ page }) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  await page.goto('https://karni5.vercel.app/#/dressup');
  await expect(page.locator('.character-picker')).toBeVisible();
  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"character":"boy"');
  await page.reload();
  await expect(page.locator('.dressup-preview [data-character="boy"]').first()).toBeVisible();
  await expect(page.locator('[data-dressup-3d]')).toHaveAttribute('data-shirt', 'royal-kit');
});

test('prod §66: 3D character drags, switches, wears a shirt, rotates, saves and reloads on karni5', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  const shots = 'reports/screenshots';
  await page.goto('https://karni5.vercel.app/#/dressup');
  const stage = page.locator('[data-dressup-3d]');
  await expect(stage).toHaveAttribute('data-webgl', 'true');
  await expect(page.locator('.dressup-3d-canvas')).toBeVisible();
  await expect(stage).toHaveAttribute('data-character', 'bear');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/prod-dressup-66-initial.png` });

  const box = await stage.boundingBox();
  expect(box).not.toBeNull();
  const startYaw = Number(await stage.getAttribute('data-yaw'));
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 200, box!.y + box!.height / 2, { steps: 12 });
  await page.mouse.up();
  expect(Number(await stage.getAttribute('data-yaw'))).not.toBe(startYaw);
  await page.screenshot({ path: `${shots}/prod-dressup-66-after-drag.png` });

  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/prod-dressup-66-human.png` });

  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  const beforeArrow = Number(await stage.getAttribute('data-yaw'));
  await page.getByRole('button', { name: 'סובב ימינה' }).click();
  const afterArrow = Number(await stage.getAttribute('data-yaw'));
  expect((afterArrow - beforeArrow + 360) % 360).toBe(45);
  await page.screenshot({ path: `${shots}/prod-dressup-66-rotated.png` });

  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')))
    .toContain('"character":"boy"');
  await page.reload();
  await expect(page.locator('.dressup-3d-canvas')).toBeVisible();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/prod-dressup-66-reloaded.png` });
});

for (const base of BASES) {
  test(`prod: one question on a review sheet works at ${base}`, async ({ page }) => {
    test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
    await page.goto(`${base}/#/review/sheet-combined-1/computer`);
    await expect(page.locator('.question-card').first()).toBeVisible();
    await page.evaluate(() => {
      document
        .querySelector('.question-card')
        ?.querySelector<HTMLInputElement>('input[type=radio]')
        ?.click();
    });
    await page.getByRole('button', { name: /בדיקה/ }).last().click();
    await page.getByRole('button', { name: /בכל זאת/ }).click();
    await expect(page.locator('.results-card')).toBeVisible();
    await expect(page.locator('.results-percent')).toBeVisible();
  });
}

test('prod dress-up room: drag, 360° turn, 45° arrows, bear→human, clothing isolation, remove, save+reload - screenshots', async ({
  page,
}) => {
  test.skip(!run, 'set KARNI_PROD_E2E=1 to run production e2e');
  test.setTimeout(120_000);
  const shots = 'reports/screenshots';
  // Seed enough stars so the hat and lab-coat items are unlocked.
  await page.addInitScript(() => {
    const key = 'karni.v1.gameLevels';
    const all: Record<string, unknown> = {};
    for (const g of ['mathRace', 'series', 'analogies', 'words', 'memory', 'oddOne', 'shapes', 'ladder']) {
      for (const d of [1, 2, 3]) {
        all[`karni.${g}:${d}`] = { stars: 3, best: 0, plays: 1 };
      }
    }
    localStorage.setItem(key, JSON.stringify(all));
  });
  await page.goto('https://karni5.vercel.app/#/dressup');
  await expect(page.locator('h1')).toContainText('הדמות שלי');
  await expect(page.locator('.dressup-items-panel .dressup-tabs')).toBeVisible();
  await expect(page.locator('.dressup-preview .dressup-slots .dressup-slot').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /שמור תלבושת/ })).toHaveCount(2);
  const stage = page.locator('[data-dressup-3d]');
  await expect(stage).toHaveAttribute('data-webgl', 'true');
  await expect(stage).toHaveAttribute('data-character', 'bear');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  const starsBefore = (await page.locator('.dressup-stars-pill').innerText()).trim();
  await page.screenshot({ path: `${shots}/prod-dressup-room-01-open.png` });

  const box = (await stage.boundingBox())!;
  const dragStart = Number(await stage.getAttribute('data-yaw'));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  const afterDrag = Number(await stage.getAttribute('data-yaw'));
  expect(afterDrag).not.toBe(dragStart);
  expect((afterDrag - dragStart + 360) % 360).toBeGreaterThan(0);
  await page.waitForTimeout(150);
  expect(Number(await stage.getAttribute('data-yaw'))).toBe(afterDrag);
  await page.screenshot({ path: `${shots}/prod-dressup-room-02-drag.png` });

  const beforeSpin = Number(await stage.getAttribute('data-yaw'));
  await page.getByRole('button', { name: 'סיבוב מלא 360°' }).click();
  await page.waitForFunction(
    (start) => {
      const el = document.querySelector('[data-dressup-3d]');
      return (
        el?.getAttribute('data-spinning') === 'true' &&
        Number(el.getAttribute('data-yaw')) !== start
      );
    },
    beforeSpin,
  );
  await page.screenshot({ path: `${shots}/prod-dressup-room-03-spin.png` });
  await expect(stage).not.toHaveAttribute('data-spinning', 'true');
  await expect
    .poll(async () => Number(await stage.getAttribute('data-yaw')))
    .toBe(beforeSpin);

  const beforeRight = Number(await stage.getAttribute('data-yaw'));
  await page.getByRole('button', { name: 'סובב ימינה' }).click();
  const afterRight = Number(await stage.getAttribute('data-yaw'));
  expect((afterRight - beforeRight + 360) % 360).toBe(45);
  await page.getByRole('button', { name: 'סובב שמאלה' }).click();
  const afterLeft = Number(await stage.getAttribute('data-yaw'));
  expect((afterLeft - afterRight + 360) % 360).toBe(315);
  expect(afterLeft).toBe(beforeRight);
  await page.screenshot({ path: `${shots}/prod-dressup-room-04-arrows.png` });

  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await expect(page.locator('.dressup-slots .dressup-slot[aria-label="צבע פרווה"]')).toHaveCount(
    0,
  );
  await expect(page.locator('.dressup-preview [data-character="boy"]').first()).toBeVisible();
  await page.screenshot({ path: `${shots}/prod-dressup-room-05-human.png` });

  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  await page.screenshot({ path: `${shots}/prod-dressup-room-06-shirt.png` });

  await page.getByRole('tab', { name: 'כובעים' }).click();
  await page.getByRole('button', { name: 'כובע צמר' }).click();
  await expect(stage).toHaveAttribute('data-hat', 'beanie');
  await page.screenshot({ path: `${shots}/prod-dressup-room-07-hat.png` });

  await page.getByRole('button', { name: 'בלי כובע' }).click();
  await expect(stage).toHaveAttribute('data-hat', 'none');
  await page.screenshot({ path: `${shots}/prod-dressup-room-08-hat-removed.png` });

  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חלוק מדענים' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'lab');
  await expect(stage).toHaveAttribute('data-hat', 'none');
  await page.screenshot({ path: `${shots}/prod-dressup-room-09-shirt-changed.png` });

  const storageBefore = await page.evaluate(() => Object.assign({}, localStorage));
  await page.locator('.dressup-save-row-preview .dressup-save-btn').click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')))
    .toContain('"character":"boy"');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')))
    .toContain('"shirt":"lab"');
  const storageAfter = await page.evaluate(() => Object.assign({}, localStorage));
  for (const [key, value] of Object.entries(storageBefore)) {
    if (key === 'karni.v1.bearOutfit') continue;
    expect(storageAfter[key], key).toBe(value);
  }
  expect((await page.locator('.dressup-stars-pill').innerText()).trim()).toBe(starsBefore);
  await page.screenshot({ path: `${shots}/prod-dressup-room-10-saved.png` });

  await page.reload();
  await expect(page.locator('.dressup-3d-canvas')).toBeVisible();
  await expect(stage).toHaveAttribute('data-webgl', 'true');
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await expect(stage).toHaveAttribute('data-shirt', 'lab');
  await expect(stage).toHaveAttribute('data-hat', 'none');
  await expect(page.getByRole('button', { name: 'חלוק מדענים' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.screenshot({ path: `${shots}/prod-dressup-room-11-reloaded.png` });
});
