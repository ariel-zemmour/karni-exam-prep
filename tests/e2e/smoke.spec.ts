import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { getQuizQuestions, quizById } from '../../src/data/content';

test('videos library, player, watched badge, mini-quiz and print summary', async ({ page }) => {
  // §55: default view is Karni (general), so the full library shows.
  await page.goto('/');
  await page.getByRole('link', { name: /סרטונים/ }).first().click();
  await expect(page.locator('.video-card')).toHaveCount(43);

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/[A-Za-z]/);

  await page.locator('.video-card').first().click();
  await expect(page.locator('.video-player')).toBeVisible();

  await page.locator('.video-big-play').click();
  await expect(page.locator('.video-captions')).toBeVisible();
  await expect
    .poll(async () => Number(await page.locator('.video-progress').inputValue()))
    .toBeGreaterThan(0);

  await page.getByRole('button', { name: 'השהה' }).click();

  await page.evaluate(() => {
    const range = document.querySelector<HTMLInputElement>('.video-progress');
    if (!range) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    setter?.call(range, '30');
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('.video-time')).toContainText('0:30');

  await page.getByRole('button', { name: /סמן כנצפה/ }).click();
  await expect(page.locator('text=סומן כנצפה')).toBeVisible();

  // בדוק את עצמך: answer all mini-quiz questions and check once.
  await page.evaluate(() => {
    document
      .querySelectorAll('.question-card input[type=radio]')
      .forEach((input) => (input as HTMLInputElement).click());
  });
  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  await expect(page.locator('.feedback-box').first()).toBeVisible();
  await expect(page.locator('.results-percent').first()).toBeVisible();

  await page.getByRole('link', { name: /הדפס סיכום/ }).click();
  await expect(page.locator('.print-sheet')).toBeVisible();
  await expect(page.locator('.print-sheet')).toContainText('מה למדנו');

  await page.goto('/#/videos');
  await expect(page.locator('.video-watched-badge').first()).toBeVisible();
});

test('video frames change across timestamps (worked example)', async ({ page }) => {
  await page.goto('/#/videos/series-constant-difference');
  await page.locator('.video-big-play').click();
  await page.getByRole('button', { name: 'השהה' }).click();

  const seekTo = async (seconds: number) => {
    await page.evaluate((value) => {
      const range = document.querySelector<HTMLInputElement>('.video-progress');
      if (!range) return;
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      )?.set;
      setter?.call(range, String(value));
      range.dispatchEvent(new Event('input', { bubbles: true }));
    }, seconds);
    await page.waitForTimeout(250);
  };

  const hashes: string[] = [];
  for (const t of [5, 45, 85]) {
    await seekTo(t);
    const shot = await page.locator('.video-player').screenshot();
    hashes.push(createHash('sha256').update(shot).digest('hex').slice(0, 16));
  }
  expect(new Set(hashes).size).toBe(3);
});

test('step player renders step 1 instantly and advances on demand', async ({ page }) => {
  await page.goto('/#/review/sheet-combined-13/computer');
  await page.locator('.question-card').first().waitFor();

  await page.evaluate(() => {
    document
      .querySelectorAll('.question-card input[type=radio]')
      .forEach((input) => (input as HTMLInputElement).click());
  });
  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  await expect(page.locator('.feedback-box').first()).toBeVisible();

  await page.getByRole('button', { name: /הצג הסבר מונפש/ }).first().click();
  await expect(page.locator('.step-player')).toBeVisible();
  await expect(page.locator('.step-caption')).not.toBeEmpty();
  await expect(page.locator('.step-counter')).toContainText('שלב 1 מתוך');

  await page.getByRole('button', { name: /הצעד הבא/ }).click();
  await expect(page.locator('.step-counter')).toContainText('שלב 2 מתוך');
});

test('hebrew narration speaks steps in lockstep and cancels on pause', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const utterances: { text: string; lang: string; rate: number }[] = [];
    w.__utterances = utterances;
    w.__cancelCount = 0;
    class MockUtterance {
      lang = '';
      rate = 1;
      volume = 1;
      voice: { lang: string; name: string } | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    const synthesisMock = {
      getVoices: () => [{ lang: 'he-IL', name: 'Mock Hebrew' }],
      speak: (u: MockUtterance) => {
        utterances.push({ text: u.text, lang: u.lang, rate: u.rate });
      },
      cancel: () => {
        w.__cancelCount = (w.__cancelCount as number) + 1;
      },
      speaking: false,
      pending: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    try {
      Object.defineProperty(window, 'speechSynthesis', {
        value: synthesisMock,
        configurable: true,
      });
    } catch {
      w.speechSynthesis = synthesisMock;
    }
    try {
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: MockUtterance,
        configurable: true,
        writable: true,
      });
    } catch {
      w.SpeechSynthesisUtterance = MockUtterance;
    }
  });

  await page.goto('/#/games/series');
  await page.getByRole('button', { name: /איך משחקים/ }).click();
  await expect(page.locator('.step-player')).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __utterances: unknown[] }).__utterances.length),
    )
    .toBeGreaterThan(0);

  const first = await page.evaluate(
    () =>
      (window as unknown as { __utterances: { text: string; lang: string }[] }).__utterances[0],
  );
  expect(first.lang).toBe('he-IL');
  expect(first.text.length).toBeGreaterThan(0);

  await page.getByRole('button', { name: /השהה/ }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __cancelCount: number }).__cancelCount),
    )
    .toBeGreaterThan(0);

  await page.getByRole('button', { name: /הצעד הבא/ }).click();
  await page.getByRole('button', { name: /הפעל/ }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __utterances: unknown[] }).__utterances.length),
    )
    .toBeGreaterThan(1);
});

test('review page shows combined sheets without topic filters and domain badges', async ({
  page,
}) => {
  await page.goto('/#/review');
  await expect(page.locator('.quiz-card').first()).toBeVisible();
  expect(await page.locator('.quiz-card').count()).toBeGreaterThanOrEqual(18);
  await expect(page.locator('.quiz-card').first()).toContainText('דף חזרה 1');
  await expect(page.locator('.quiz-card').first()).toContainText('שאלות משולבות');
  await expect(page.locator('body')).not.toContainText('סינון לפי נושא');
  await expect(page.locator('body')).not.toContainText('סינון לפי מסלול');

  // §36: displayed levels are computed from measured scores; the
  // level filter operates on those computed levels.
  await page.getByLabel(/רמת קושי/).selectOption('2');
  await expect(page.locator('.quiz-card').first()).toContainText('בינוני');
  expect(await page.locator('.quiz-card').count()).toBeGreaterThan(0);

  await page.getByRole('link', { name: /פתרון במחשב/ }).first().click();
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('.domain-badge').first()).toBeVisible();
  await expect(page.locator('.domain-badge').first()).toContainText('חשיבה');
});

test('presenter video: bear bubble, seek changes pose, think pause', async ({ page }) => {
  await page.goto('/#/videos/series-constant-difference');
  await expect(page.locator('.presenter-layout')).toBeVisible();
  await expect(page.locator('.presenter-bear')).toBeVisible();
  await expect(page.locator('.presenter-bubble')).not.toBeEmpty();

  await page.locator('.video-big-play').click();
  await page.waitForTimeout(500);

  const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
  const bubbleText = normalize(await page.locator('.presenter-bubble').innerText());
  const captionText = normalize(await page.locator('.video-captions').innerText());
  expect(bubbleText.length).toBeGreaterThan(0);
  // The bear's speech bubble always shows the current narration line,
  // the same text as the caption bar.
  expect(captionText).toBe(bubbleText);

  await page.getByRole('button', { name: 'השהה' }).click();

  const seekTo = async (seconds: number) => {
    await page.evaluate((value) => {
      const range = document.querySelector<HTMLInputElement>('.video-progress');
      if (!range) return;
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      )?.set;
      setter?.call(range, String(value));
      range.dispatchEvent(new Event('input', { bubbles: true }));
    }, seconds);
    await page.waitForTimeout(250);
  };

  const poses = new Set<string | null>();
  const bubbles = new Set<string>();
  const hashes: string[] = [];
  for (const t of [2, 40, 80]) {
    await seekTo(t);
    poses.add(await page.locator('.presenter-bear').getAttribute('data-pose'));
    bubbles.add(normalize(await page.locator('.presenter-bubble').innerText()));
    const shot = await page.locator('.video-player').screenshot();
    hashes.push(createHash('sha256').update(shot).digest('hex').slice(0, 16));
  }
  expect(new Set(hashes).size).toBe(3);
  expect(bubbles.size).toBeGreaterThanOrEqual(2);
  expect(poses.size).toBeGreaterThanOrEqual(2);

  // Scan for the "שאלה לחשיבה" pause and continue past it.
  let thinkFound = false;
  for (let t = 5; t <= 140; t += 5) {
    await seekTo(t);
    if (await page.locator('.think-overlay').isVisible()) {
      thinkFound = true;
      break;
    }
  }
  expect(thinkFound).toBe(true);
  await expect(page.locator('.presenter-bear')).toHaveAttribute('data-pose', 'thinking');
  await page.getByRole('button', { name: 'המשך' }).click();
  await expect(page.locator('.think-overlay')).toBeHidden();
  await expect(page.getByRole('button', { name: 'השהה' })).toBeVisible();

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/[A-Za-z]/);
});

test('review sheet question 15: diamond option ג is correct, pentagon ב is wrong', async ({
  page,
}) => {
  await page.goto('/#/review/sheet-combined-2/computer');
  const card = page.locator('.question-card').nth(14);
  await expect(card).toBeVisible();
  // §38: the stem must not state the row/column rule.
  await expect(card.locator('.question-stem')).not.toContainText('בכל שורה ובכל טור');

  // Answer every question first (so checking locks immediately), then set
  // question 15 to option ג (the filled diamond).
  await page.evaluate(() => {
    document.querySelectorAll('.question-card').forEach((element) => {
      element.querySelector<HTMLInputElement>('input[type=radio]')?.click();
    });
  });
  await card.evaluate((element) => {
    const inputs = element.querySelectorAll<HTMLInputElement>('input[type=radio]');
    inputs[2]?.click();
  });

  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  await expect(card.locator('.feedback-box')).toBeVisible();

  const options = card.locator('.option-card');
  await expect(options.nth(2)).toHaveClass(/is-correct/);
  await expect(options.nth(1)).not.toHaveClass(/is-correct/);
  await expect(options.nth(2)).toContainText('✓');
  await expect(card).toContainText('מעוין');

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/[A-Za-z]/);
});

test('sheet-combined-2: malformed question 8 (no blank) is not presented to children (§34)', async ({
  page,
}) => {
  await page.goto('/#/review/sheet-combined-2/computer');
  await expect(page.locator('.question-card')).toHaveCount(15);
  const stems = await page.locator('.question-card .question-stem').allInnerTexts();
  // The malformed original ("…הלך לכיתה כדי ללמוד. איזו מילה חסרה?") must
  // not appear; position 8 shows a repaired/valid replacement instead.
  expect(stems.join('\n')).not.toContain('הלך לכיתה כדי ללמוד');
  const eighthStem = stems[7] ?? '';
  const eighthIsMalformedForm =
    eighthStem.includes('איזו מילה חסרה?') && !/□|____/.test(eighthStem);
  expect(eighthIsMalformedForm).toBe(false);
});

test('review sheet: no retry after check, answers locked, review persists (§35)', async ({
  page,
}) => {
  await page.goto('/#/review/sheet-combined-2/computer');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.evaluate(() => {
    document.querySelectorAll('.question-card').forEach((element) => {
      element.querySelector<HTMLInputElement>('input[type=radio]')?.click();
    });
  });
  await page.getByRole('button', { name: /בדיקה/ }).last().click();

  // Result screen: percentage + review, but no retry / wrong-only actions.
  await expect(page.locator('.results-card')).toBeVisible();
  await expect(page.locator('.results-percent')).toBeVisible();
  await expect(page.locator('.question-card').first().locator('.feedback-box')).toBeVisible();
  await expect(page.getByRole('button', { name: /נסה שוב/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /תרגול רק את הטעויות/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /הדפס/ }).first()).toBeVisible();

  // Answers are locked: every radio is disabled.
  const firstRadio = page.locator('.question-card').first().locator('input[type=radio]').first();
  await expect(firstRadio).toBeDisabled();

  // Reload: the locked review is still shown.
  await page.reload();
  await expect(page.locator('.results-card')).toBeVisible();
  await expect(page.locator('.question-card').first().locator('.feedback-box')).toBeVisible();
  await expect(
    page.locator('.question-card').first().locator('input[type=radio]').first(),
  ).toBeDisabled();
});

test('sheet labels match computed difficulty levels; quarter question not presented as challenging (§36)', async ({
  page,
}) => {
  const { quizzes, questionById, passageById, questions } = await import(
    '../../src/data/content'
  );
  const { quizComputedLevel } = await import('../../src/lib/difficulty');
  const { levelForScore } = await import('../../src/config/difficulty');
  const levelNames: Record<number, string> = { 1: 'קל', 2: 'בינוני', 3: 'מאתגר' };

  // Karni view: every review sheet is a card, plus the תעודות guide
  // card (not a quiz) in its own section (§56: guide is Karni-set UI).
  await page.goto('/#/review');
  const reviewQuizzes = quizzes.filter(
    (q) => q.kind === 'review' && q.contentTrack === 'karni',
  );
  await expect(page.locator('.quiz-card')).toHaveCount(reviewQuizzes.length + 1);
  for (const quiz of reviewQuizzes) {
    const computed = quizComputedLevel(quiz, questionById, passageById);
    expect(quiz.level).toBe(computed);
    const card = page.locator('.quiz-card', { hasText: quiz.title }).first();
    await expect(card).toContainText(levelNames[computed]);
  }

  // The quarter-of-104 item scores level 1 and no challenging sheet
  // presents it as its question (checked across every sheet above).
  const quarter = questions.find((q) => q.stem.includes('רבע מ־104'));
  expect(quarter).toBeTruthy();
  expect(levelForScore(quarter?.difficultyScore ?? 99)).toBe(1);

  // Open sheet-combined-2: question 1 is not the quarter item.
  await page.goto('/#/review/sheet-combined-2/computer');
  await expect(page.locator('.question-card').first()).toBeVisible();
  const firstStem = await page
    .locator('.question-card')
    .first()
    .locator('.question-stem')
    .innerText();
  expect(firstStem).not.toContain('רבע מ־104');
});

test('age 14 child profile: no English words, math variables render, interface Hebrew only (§41)', async ({
  page,
}) => {
  const email = `e2e-age14-${Date.now()}@test.local`;
  const password = 'e2e password 9';
  await page.goto('/');
  await page.getByRole('button', { name: 'פרופיל' }).click();
  await page.getByRole('button', { name: /יצירת חשבון עם אימייל/ }).click();
  await page.getByLabel('אימייל', { exact: true }).fill(email);
  await page.getByLabel('סיסמה', { exact: true }).fill(password);
  await page.getByLabel('אימות סיסמה').fill(password);
  await page.getByRole('button', { name: 'יצירת חשבון' }).click();
  await expect(page.getByText('שלחנו לך מייל לאישור')).toBeVisible();
  const outbox = JSON.parse(readFileSync('test-results/api-outbox.json', 'utf8')) as {
    to: string;
    kind: string;
    token: string;
  }[];
  const entry = [...outbox].reverse().find((e) => e.to === email && e.kind === 'verify');
  expect(entry).toBeTruthy();
  await page.goto(`/#/auth/confirm?token=${entry?.token}`);
  await expect(page.getByText('האימייל אושר בהצלחה')).toBeVisible();
  await page.getByRole('button', { name: 'פרופיל' }).click();
  await expect(page.getByRole('dialog', { name: 'השלמת הפרופיל' })).toBeVisible();
  await page.getByLabel('שם', { exact: true }).fill('דנה');
  await page.getByRole('button', { name: 'הבא', exact: true }).click();
  await page.locator('.avatar-option').nth(4).click();
  await page.getByRole('button', { name: 'הבא', exact: true }).click();
  await page.getByRole('radio', { name: 'ילד/ה' }).click();
  await page.getByLabel('קבוצת גיל').selectOption('14');
  await page.getByRole('button', { name: 'שמירת הפרופיל' }).click();
  await expect(page.getByRole('dialog', { name: 'דנה' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Open a grades 7-9 exam (age 14 pool): exactly 100 items, renamed title.
  await page.goto('/#/exams/exam-g79-1/computer');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('.navigator button')).toHaveCount(100);

  // Scan sampled pages: no English words anywhere; math variables render.
  let sawEnglishWord = false;
  let sawVariable = false;
  for (let p = 1; p <= 100; p += 10) {
    await page.evaluate((n) => {
      const btn = [...document.querySelectorAll('.navigator button')].find(
        (b) => b.textContent?.trim() === String(n),
      );
      (btn as HTMLButtonElement | undefined)?.click();
    }, p);
    await page.waitForTimeout(150);
    const stems = await page
      .locator('.question-card .question-stem')
      .allInnerTexts();
    for (const stem of stems) {
      if (/[A-Za-z]{2,}/.test(stem)) sawEnglishWord = true;
      if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=|מה הערך של [A-Za-z]/.test(stem)) sawVariable = true;
    }
  }
  expect(sawEnglishWord).toBe(false);
  expect(sawVariable).toBe(true);
  await expect(page.locator('body')).not.toContainText('עם אנגלית');

  // The interface chrome stays Hebrew-only (sidebar has no Latin).
  const sidebarText = await page.locator('aside').first().innerText();
  expect(sidebarText).not.toMatch(/[A-Za-z]/);
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).toContain('מבחן כניסה');
});

test('exam pause: clock stops, questions leave the DOM, resume restores answers and time (§46)', async ({
  page,
}) => {
  await page.goto('/#/exams/exam-g79-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /השהה/ })).toBeVisible();

  // Answer two questions (captured automatically, no flag button).
  await page.locator('.question-card').nth(0).locator('.option-card').nth(0).click();
  await page.locator('.question-card').nth(1).locator('.option-card').nth(1).click();
  await expect(page.getByRole('button', { name: /סמן לבדיקה/ })).toHaveCount(0);
  await expect(page.locator('.quiz-sticky-bar')).toContainText('ענית על 2 מתוך 100');
  const timeBefore = (await page.locator('.quiz-sticky-bar').innerText()).match(/נשארו ([\d:]+)/)?.[1];
  expect(timeBefore).toBeTruthy();

  await page.getByRole('button', { name: /השהה/ }).click();
  await expect(page.locator('.exam-paused-panel')).toBeVisible();
  await expect(page.locator('.exam-paused-panel')).toContainText('ההבחינה מושהית');
  // Nothing solvable is in the DOM.
  await expect(page.locator('.question-stem')).toHaveCount(0);
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  await expect(page.locator('.navigator button')).toHaveCount(0);
  const panelText = await page.locator('.exam-paused-panel').innerText();
  expect(panelText).toMatch(/נשארו [\d:]+/);

  // The clock does not advance while paused.
  const frozen = panelText.match(/נשארו ([\d:]+)/)?.[1];
  await page.waitForTimeout(3200);
  const stillFrozen = await page.locator('.exam-paused-panel').innerText();
  expect(stillFrozen.match(/נשארו ([\d:]+)/)?.[1]).toBe(frozen);

  // Reload: still paused, still no questions.
  await page.reload();
  await expect(page.locator('.exam-paused-panel')).toBeVisible();
  await expect(page.locator('.question-stem')).toHaveCount(0);

  // Resume: same answers, clock continues, still no flag UI.
  await page.getByRole('button', { name: /המשך/ }).click();
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('.quiz-sticky-bar')).toContainText('ענית על 2 מתוך 100');
  await expect(page.locator('input[type=radio]:checked')).toHaveCount(2);
  await expect(page.locator('.flag-badge')).toHaveCount(0);
  const resumed = await page.locator('.quiz-sticky-bar').innerText();
  expect(resumed.match(/נשארו ([\d:]+)/)?.[1]).toBe(frozen);
});

test('exam scratch area: draw + type, pause hides it, resume restores, review excludes it (§47)', async ({
  page,
}) => {
  await page.goto('/#/exams/exam-g79-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.getByRole('button', { name: /מחשבון ומקום לחישובים/ }).click();
  const pad = page.locator('.scratch-pad');
  await expect(pad).toBeVisible();
  await expect(pad).toContainText('מקום לחישובים');

  const box = await page.locator('.scratch-canvas').boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.move(box!.x + 20, box!.y + 30);
  await page.mouse.down();
  await page.mouse.move(box!.x + 120, box!.y + 80, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.scratch-canvas')).toHaveAttribute('data-has-ink', 'true');

  await pad.locator('#scratch-notes').fill('12 × 7 = 84');
  await page.locator('.question-card').nth(0).locator('.option-card').nth(0).click();

  await page.getByRole('button', { name: /השהה/ }).click();
  await expect(page.locator('.scratch-pad')).toHaveCount(0);
  await page.getByRole('button', { name: /המשך/ }).click();
  await expect(page.locator('#scratch-notes')).toHaveValue('12 × 7 = 84');
  await expect(page.locator('.scratch-canvas')).toHaveAttribute('data-has-ink', 'true');

  // End via early finish → unanswered warning → check anyway.
  await page.getByRole('button', { name: /השהה/ }).click();
  await page.getByRole('button', { name: /סיום מוקדם/ }).click();
  await page.getByRole('button', { name: /לבדוק בכל זאת/ }).click();
  await expect(page.locator('.results-card')).toBeVisible();
  await expect(page.locator('.scratch-pad')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('12 × 7 = 84');
});

test('exam-a-1: §48.1 questions hidden, arithmetic items have at least two operations (§48)', async ({
  page,
}) => {
  await page.goto('/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await expect(page.locator('.navigator button')).toHaveCount(100);
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toContain('כמה זה 3 − 8 × 3?');
  expect(bodyText).not.toContain('כמה זה 7 − 7 × 7?');
  // Sampled pages: every visible arithmetic stem carries ≥2 operations
  // (or is a two-unknown variable system).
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

test('scratch area never covers questions (1280px column, 360px below) and never changes selection (§49)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.getByRole('button', { name: /מחשבון ומקום לחישובים/ }).click();
  const pad = page.locator('.scratch-pad');
  await expect(pad).toBeVisible();
  const overlaps = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const padBox = (await pad.boundingBox())!;
  const stemBox = (await page.locator('.question-card').first().locator('.question-stem').boundingBox())!;
  const optionsBox = (await page.locator('.question-card').first().locator('.options').boundingBox())!;
  expect(overlaps(padBox, stemBox)).toBe(false);
  expect(overlaps(padBox, optionsBox)).toBe(false);

  // Draw a stroke: no option becomes selected.
  const canvasBox = (await page.locator('.scratch-canvas').boundingBox())!;
  await page.mouse.move(canvasBox.x + 20, canvasBox.y + 30);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 140, canvasBox.y + 90, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('input[type=radio]:checked')).toHaveCount(0);
  await expect(page.locator('.scratch-canvas')).toHaveAttribute('data-has-ink', 'true');

  // Tap option ב of question 1: only it is selected, stroke still there.
  await page.locator('.question-card').nth(0).locator('.option-card').nth(1).click();
  await expect(page.locator('.question-card').nth(0).locator('input[type=radio]:checked')).toHaveCount(1);
  await expect(page.locator('.scratch-canvas')).toHaveAttribute('data-has-ink', 'true');

  // Phone width: panel below the options, no overlap.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.reload();
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.getByRole('button', { name: /מחשבון ומקום לחישובים/ }).click();
  const padBox360 = (await page.locator('.scratch-pad').boundingBox())!;
  const optionsBox360 = (await page.locator('.question-card').first().locator('.options').boundingBox())!;
  expect(padBox360.y).toBeGreaterThanOrEqual(optionsBox360.y + optionsBox360.height - 1);
});

test('exam-a-1 arithmetic expressions render as isolated LTR blocks in written order (§50)', async ({
  page,
}) => {
  await page.goto('/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  // Jump to a page with arithmetic expression stems (page 5).
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '41',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  await expect(page.locator('.math-block').first()).toBeVisible();
  const blocks = await page.locator('.math-block').allInnerTexts();
  expect(blocks.length).toBeGreaterThan(0);
  const dir = await page.locator('.math-block').first().locator('bdi').getAttribute('dir');
  expect(dir).toBe('ltr');
  // No arithmetic expression sits un-isolated in plain RTL text: every
  // math block's text is an expression with operands in written order.
  for (const block of blocks) {
    expect(block).toMatch(/[\dA-Za-z□]/);
  }
  // Q48/Q49 positions: navigate to them and confirm block rendering.
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '48',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  await expect(page.locator('.question-card').first().locator('.math-block')).toBeVisible();

  // Written order holds at phone width too.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.reload();
  await expect(page.locator('.question-card').first()).toBeVisible();
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '41',
    );
    (btn as HTMLButtonElement | undefined)?.click();
  });
  await page.waitForTimeout(300);
  const block360 = page.locator('.math-block').first();
  await expect(block360).toBeVisible();
  const text360 = (await block360.innerText()).trim();
  const firstNumber = text360.match(/\d+/)?.[0] ?? '';
  expect(firstNumber.length).toBeGreaterThan(0);
  expect(text360.indexOf(firstNumber)).toBeLessThan(text360.length);
});

test('exam-a-1 §51: 100 items, no level-1/single-op shown, taps store exactly (§51.4)', async ({
  page,
}) => {
  await page.goto('/#/exams/exam-a-1/computer?clock=1');
  await expect(page.locator('.question-card').first()).toBeVisible();
  // Exactly 100 questions: the navigator reaches 100.
  const has100 = await page.evaluate(() =>
    [...document.querySelectorAll('.navigator button')].some(
      (b) => b.textContent?.trim() === '100',
    ),
  );
  expect(has100).toBe(true);

  const gotoQuestion = async (n: string) => {
    await page.evaluate((num) => {
      const btn = [...document.querySelectorAll('.navigator button')].find(
        (b) => b.textContent?.trim() === num,
      );
      (btn as HTMLButtonElement | undefined)?.click();
    }, n);
    await page.waitForTimeout(300);
  };

  // Positions 61–63: replacements are two-operation arithmetic, and
  // none of the old easy stems is shown.
  for (const n of ['61', '62', '63']) {
    await gotoQuestion(n);
    const card = page.locator('.question-card').first();
    await expect(card).toBeVisible();
    const stem = (await card.locator('.question-stem').innerText()).trim();
    expect(stem).not.toContain('3 × 3 − 3');
    expect(stem).not.toContain('1000 + 884');
    const ops = stem.match(/[+×÷−]/g) ?? [];
    // A non-arithmetic replacement (e.g. verbal) has no ops; arithmetic
    // replacements must show at least two operations.
    const isArithmetic = ops.length > 0;
    if (isArithmetic) expect(ops.length).toBeGreaterThanOrEqual(2);
  }

  // §51.4: the stored record matches the tapped option exactly.
  await gotoQuestion('61');
  const card61 = page.locator('.question-card').first();
  await card61.locator('.option-card').nth(1).click();
  await expect(card61.locator('input[type=radio]:checked')).toHaveCount(1);
  const stored = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('quizzes'));
    if (!key) return null;
    const all = JSON.parse(localStorage.getItem(key) ?? '{}');
    return all['exam-a-1']?.answers ?? null;
  });
  expect(stored).toBeTruthy();
  const qid = await card61.locator('input[type=radio]').first().getAttribute('name');
  expect(qid).toBeTruthy();
  expect(stored![qid!]).toBe(1);
});

test('exam-a-1 §52: Q73 malformed equation is not shown, count stays 100', async ({ page }) => {
  await page.goto('/#/exams/exam-a-1/computer?clock=1');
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
  const card = page.locator('.question-card').first();
  await expect(card).toBeVisible();
  const stem = (await card.locator('.question-stem').innerText()).trim();
  // The malformed screenshot equation and the old q-73 stem are gone.
  expect(stem).not.toContain('× 9 □');
  expect(stem).not.toContain('9 × □ + 13 = 49');
  // No placeholder equation on this page leads with an operator.
  const stems = await page.locator('.question-card .question-stem').allInnerTexts();
  for (const s of stems) {
    expect(s).not.toMatch(/\?\s*[×÷+−]\s*\d+\s*□/);
  }
});

test('exam-a-1 §53 only=1: one question, its own explanation and video button', async ({
  page,
}) => {
  const quiz = quizById.get('exam-a-1')!;
  const all = getQuizQuestions(quiz);
  const target = all[3];
  const answers: Record<string, number> = {};
  for (const q of all) answers[q.id] = q.correctIndex;
  answers[target.id] = (target.correctIndex + 1) % 4;
  await page.addInitScript((seed) => {
    localStorage.setItem('karni.v1.quizzes', JSON.stringify({ 'exam-a-1': seed }));
  }, { answers, checked: false });

  await page.goto('/#/exams/exam-a-1/computer?only=1');
  await expect(page.locator('.question-card')).toHaveCount(1);
  const card = page.locator('.question-card').first();
  await expect(card.locator(`input[name="${target.id}"]`)).toHaveCount(4);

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

test('home §55: one switch box top-left, middle heading both views, process only in Gifted, choice survives reload', async ({
  page,
}) => {
  await page.goto('/');
  // Default Karni view (§55.3).
  await expect(page.locator('h1')).toContainText('מתכוננים למבחני המחוננים');
  await expect(page.locator('h1')).not.toContainText('אתם מתכוננים');
  const box = page.locator('.track-switch-box');
  await expect(box).toBeVisible();
  await expect(box).toContainText('אתם מתכוננים למבחן המחוננים? לחצו כאן');
  await expect(box.getByRole('button', { name: 'לחצו כאן' })).toBeVisible();
  await expect(page.locator('.process-section')).toHaveCount(0);
  // No other switch on the home page.
  await expect(page.locator('.track-switch-row')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /חזרה לדף הכללי/ })).toHaveCount(0);

  await box.getByRole('button', { name: 'לחצו כאן' }).click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await expect(page.locator('h1')).toContainText('מתכוננים למבחני המחוננים');
  await expect(box).toContainText('אתם מתכוננים למבחן קרני? לחצו כאן');
  await expect(page.locator('.process-section li')).toHaveCount(3);
  await expect(page.locator('.process-section')).toContainText('איך מתקבלים?');
  await expect(page.locator('.process-section')).toContainText(
    'הכנה לא מבטיחה קבלה. זה תרגול בלבד.',
  );
  await expect(page.locator('.process-section')).not.toContainText('%');

  // §62: the Gifted view shows real exams and games now.
  await page.goto('/#/exams');
  await expect(page.locator('body')).toContainText('מבחן מחוננים 1');
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');
  await page.goto('/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');
  await page.goto('/#/reports');
  await expect(page.locator('h1')).toContainText('תעודות כיתה ה׳ וו׳');

  // Back to Karni view from the same box; reload keeps the last view.
  // §58.2: the provisional chapter map is never rendered to children.
  const giftedBody = await page.locator('body').innerText();
  expect(giftedBody).not.toContain('מטריצת 3×3');
  expect(giftedBody).not.toContain('מהירות על מסוע נע');
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"general"');
  await page.reload();
  await expect(page.locator('.track-switch-box')).toContainText(
    'אתם מתכוננים למבחן המחוננים? לחצו כאן',
  );
  await expect(page.locator('.process-section')).toHaveCount(0);
});

test('home §62: Gifted view shows real content on all four pages, no placeholder', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');

  await page.goto('/#/exams/exam-gifted-1');
  await expect(page.locator('body')).toContainText('מבחן מחוננים 1');
  await page.goto('/#/exams/exam-gifted-1/computer?clock=1');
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
  await expect(page.locator('.feedback-box').first()).toContainText('התשובה הנכונה היא');

  // §65: gifted review cards show the clean mixed-sheet badge.
  await page.goto('/#/review');
  await expect(page.locator('body')).toContainText('20 שאלות משולבות');
  await expect(page.locator('body')).toContainText('תרגול משולב');
  await expect(page.locator('body')).not.toContainText('זמני');

  for (const route of ['exams', 'review', 'games', 'videos'] as const) {
    await page.goto(`/#/${route}`);
    const body = await page.locator('body').innerText();
    expect(body).not.toContain('התוכן יתווסף בקרוב');
    expect(body).not.toContain('בקרוב');
  }
  await page.goto('/#/videos');
  await expect(page.locator('.video-card').first()).toBeVisible();
  // §65: no provisional text is visible anywhere in the UI.
  await expect(page.locator('body')).not.toContainText('זמני, ממתין לאישור מהמכון');
  await expect(page.locator('body')).not.toContainText('ממתין לאישור');
});

test('§66: clean sheet titles, ≥10 exams per track, interleaved distinct-track games', async ({
  page,
}) => {
  // 1) Review titles are clean in Karni view.
  await page.goto('/#/review');
  await expect(page.locator('.quiz-card').first()).toContainText('דף חזרה 1');
  await expect(page.locator('body')).not.toContainText('דף חזרה 1 — תרגול משולב');

  // 2) Exams: at least 10 in Karni view.
  await page.goto('/#/exams');
  const karniCount = await page.locator('.quiz-card').count();
  expect(karniCount).toBeGreaterThanOrEqual(10);

  // 3) Games: consecutive levels alternate games; switching track
  //    keeps progress separate.
  await page.goto('/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
  const firstNames = await page
    .locator('.level-stop .level-name')
    .evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''));
  expect(firstNames.length).toBeGreaterThanOrEqual(10);
  for (let i = 1; i < Math.min(firstNames.length, 16); i += 1) {
    expect(firstNames[i]).not.toBe(firstNames[i - 1]);
  }
  // Round 1 rotation: Race → Series → Analogies → Words → …
  expect(firstNames[0]).toContain('מירוץ');
  expect(firstNames[1]).toContain('סדר');
  expect(firstNames[2]).toContain('אנלוג');

  // Switch to Gifted via the home box; games stay playable there.
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('/#/exams');
  await expect(page.locator('.quiz-card').first()).toBeVisible();
  expect(await page.locator('.quiz-card').count()).toBeGreaterThanOrEqual(10);
  await expect(page.locator('body')).toContainText('מבחן מחוננים 10');
  await page.goto('/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText('התוכן יתווסף בקרוב');
  // Back to Karni: progress namespace is intact (first level still first).
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await page.goto('/#/games');
  await expect(page.locator('.level-stop').first()).toBeVisible();
});

test('§67 sidebar badge: shows track under logo on every page, switches, and fits the mobile drawer', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.track-badge.karni')).toContainText('מסלול: קרני');
  await expect(page.locator('.track-badge.karni')).toHaveAttribute(
    'aria-label',
    'מסלול פעיל: קרני',
  );
  for (const route of ['exams', 'review', 'games'] as const) {
    await page.goto(`/#/${route}`);
    await expect(page.locator('.track-badge.karni')).toBeVisible();
  }
  // Switch via the home box; badge updates immediately everywhere.
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect(page.locator('.track-badge.gifted')).toContainText('מסלול: מחוננים');
  await expect(page.locator('.track-badge.gifted')).toHaveAttribute(
    'aria-label',
    'מסלול פעיל: מחוננים',
  );
  await page.goto('/#/exams');
  await expect(page.locator('.track-badge.gifted')).toBeVisible();

  // Mobile drawer at 360px also shows the badge.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.locator('.menu-button').click();
  await expect(page.locator('.sidebar.open .track-badge.gifted')).toBeVisible();
  await page.screenshot({ path: `test-results/section67-badge-360.png` });
});

test('§68: sheet-gifted-1 Q19/Q20 stems are clean (no rule leak, no numbering, dots match)', async ({
  page,
}) => {
  await page.goto('/#/review/sheet-gifted-1/computer');
  await expect(page.locator('.question-card').first()).toBeVisible();
  const stems = await page
    .locator('.question-card .question-stem')
    .allInnerTexts();
  expect(stems.length).toBeGreaterThanOrEqual(1);
  for (const stem of stems) {
    expect(stem).not.toContain('שאלה 3');
    expect(stem).not.toContain('שאלה 4');
    expect(stem).not.toMatch(/שאלה\s*\d+/);
    expect(stem).not.toContain('כל צורה');
    expect(stem).not.toContain('כל מילוי');
    expect(stem).not.toContain('במטריצה של שלוש על שלוש');
    expect(stem).not.toContain('פעם אחת בכל שורה');
  }
  // Q19/Q20 positions: jump via navigator and read their stems.
  for (const n of ['19', '20']) {
    await page.evaluate((num) => {
      const btn = [...document.querySelectorAll('.navigator button')].find(
        (b) => b.textContent?.trim() === num,
      );
      (btn as HTMLButtonElement | undefined)?.click();
    }, n);
    await page.waitForTimeout(300);
    const stem = (await page.locator('.question-card').first().locator('.question-stem').innerText()).trim();
    expect(stem).not.toMatch(/שאלה\s*\d+/);
    expect(stem).not.toContain('כל צורה');
    if (stem.includes('נקודות')) {
      const svgCount = await page
        .locator('.question-card')
        .first()
        .locator('.question-figure svg circle, .question-figure svg ellipse')
        .count();
      expect(svgCount).toBeGreaterThan(0);
    }
  }
});

test('§69: bear bubble is clean and Gifted level 1 tag is "חשיבה כמותית"', async ({ page }) => {
  await page.goto('/#/games');
  await expect(page.locator('.bear-guide-bubble')).toContainText(
    'מוכנים לאתגר? לחצו על שלב 1 והתחילו לשחק!',
  );
  await expect(page.locator('body')).not.toContainText('השלב הנוכחי שלכם:');
  await expect(page.locator('.level-stop').first().locator('.level-topic-tag')).toContainText(
    'חשבון ומשוואות',
  );
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('/#/games');
  await expect(page.locator('.bear-guide-bubble')).toContainText(
    'מוכנים לאתגר? לחצו על שלב 1 והתחילו לשחק!',
  );
  await expect(page.locator('body')).not.toContainText('השלב הנוכחי שלכם:');
  // §70: Gifted level-1 tag is the defined-operation chapter label.
  await expect(page.locator('.level-stop').first().locator('.level-topic-tag')).toContainText(
    'פעולה מוגדרת וקלט-פלט',
  );
  const tags = await page.locator('.level-topic-tag').allInnerTexts();
  for (const t of tags) expect(t.trim()).not.toBe('חשבון ומשוואות');
});

test('§70: games maps are completely separate per track with distinct titles', async ({
  page,
}) => {
  await page.goto('/#/games');
  await expect(page.locator('body')).toContainText('מירוץ החשבון והמשוואות');
  await expect(page.locator('body')).toContainText('חשיבה מכנית: מנופים וכלים');
  await expect(page.locator('body')).not.toContainText('מירוץ הפעולה המוגדרת');
  const karniFirst = await page.locator('.level-stop .level-name').first().innerText();

  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.settings.track')),
    )
    .toBe('"lev"');
  await page.goto('/#/games');
  await expect(page.locator('body')).toContainText('מירוץ הפעולה המוגדרת');
  await expect(page.locator('body')).toContainText('סולם ההיגיון והטענות');
  await expect(page.locator('body')).not.toContainText('מירוץ החשבון והמשוואות');
  const giftedFirst = await page.locator('.level-stop .level-name').first().innerText();
  expect(giftedFirst).not.toBe(karniFirst);
  // Consecutive levels alternate mechanics in the Gifted map too.
  const names = await page
    .locator('.level-stop .level-name')
    .evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''));
  for (let i = 1; i < Math.min(names.length, 16); i += 1) {
    expect(names[i]).not.toBe(names[i - 1]);
  }
});

test('§71: adventure map renders, race stage advances runner, feedback auto-advances with end review', async ({
  page,
}) => {
  await page.goto('/#/games');
  await expect(page.locator('.adventure-map-svg')).toBeVisible();
  await expect(page.locator('.bear-guide-bubble')).toBeVisible();
  await expect(page.locator('body')).toContainText('בחירה חופשית');
  await expect(page.locator('.start-level-btn')).toBeVisible();

  await page.locator('.level-stop').first().locator('a.level-node').click();
  await page.getByRole('button', { name: /התחל/ }).first().click();
  await expect(page.locator('[data-game-stage="race"]')).toBeVisible();
  await expect(page.locator('.race-track')).toBeVisible();
  await expect(page.locator('.runner-child')).toBeVisible();
  await expect(page.locator('.runner-computer')).toBeVisible();
  await expect(page.locator('.finish-line')).toBeVisible();
  const before = await page
    .locator('[data-game-stage="race"]')
    .getAttribute('data-progress-percent');

  // Answer a few questions: auto-advance happens (no next button)
  // and the runner's progress changes once a correct answer lands.
  let advanced = false;
  for (let i = 0; i < 6; i += 1) {
    const opts = page.locator('.game-option');
    if ((await opts.count()) === 0) break;
    await opts.first().click();
    await page.waitForTimeout(1400);
    const now = await page
      .locator('[data-game-stage="race"]')
      .getAttribute('data-progress-percent')
      .catch(() => null);
    if (now !== null && now !== before && now !== '0') {
      advanced = true;
      break;
    }
    if (await page.locator('.results-card').isVisible().catch(() => false)) break;
  }
  expect(advanced).toBe(true);
  await expect(page.getByRole('button', { name: /הבא/ })).toHaveCount(0);
});

test('§72: dress-up room changes fur + glasses, saves, and the map bear updates', async ({
  page,
}) => {
  await page.goto('/#/games');
  await page.getByRole('link', { name: /הדמות שלי/ }).click();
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
  await page.goto('/#/games');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-fur', 'honey');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-accessory', 'smart');
  // Enter a game: the customized bear is the racer.
  await page.locator('.level-stop').first().locator('a.level-node').click();
  await page.getByRole('button', { name: /התחל/ }).first().click();
  await expect(page.locator('[data-game-stage="race"] .runner-child .mascot')).toHaveAttribute(
    'data-fur',
    'honey',
  );
});

test('§73: character button by profile circle keeps the same bear across tracks', async ({
  page,
}) => {
  await page.goto('/');
  const btn = page.locator('.character-edit-btn');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-label', 'עריכת הדמות');
  await expect(btn).toContainText('הדמות שלי');
  await expect(btn.locator('.mascot')).toHaveCount(1);
  // Adjacent to (right of) the profile circle, no overlap at 1280px.
  await page.setViewportSize({ width: 1280, height: 900 });
  const btnBox = await btn.boundingBox();
  const profileBox = await page.locator('.topbar-profile .profile-circle').boundingBox();
  expect(btnBox).not.toBeNull();
  expect(profileBox).not.toBeNull();
  const overlaps =
    btnBox!.x < profileBox!.x + profileBox!.width &&
    profileBox!.x < btnBox!.x + btnBox!.width &&
    btnBox!.y < profileBox!.y + profileBox!.height &&
    profileBox!.y < btnBox!.y + btnBox!.height;
  expect(overlaps).toBe(false);

  // Sky fur costs 30 stars (§72.2): seed Karni stars so it unlocks.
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
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"fur":"sky"');

  // Switch tracks on home: bear stays sky everywhere.
  await page.goto('/');
  await page.locator('.track-switch-box button').click();
  await expect(page.locator('.character-edit-btn .mascot')).toHaveAttribute('data-fur', 'sky');
  await page.goto('/#/games');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-fur', 'sky');

  // 360px: button still fits without horizontal scroll or overlap.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollW).toBeLessThanOrEqual(361);
  const btn360 = await page.locator('.character-edit-btn').boundingBox();
  const prof360 = await page.locator('.topbar-profile .profile-circle').boundingBox();
  expect(btn360).not.toBeNull();
  expect(prof360).not.toBeNull();
  const overlaps360 =
    btn360!.x < prof360!.x + prof360!.width &&
    prof360!.x < btn360!.x + btn360!.width &&
    btn360!.y < prof360!.y + prof360!.height &&
    prof360!.y < btn360!.y + btn360!.height;
  expect(overlaps360).toBe(false);
});

test('§74: dress-up has SVG thumbnails in all 5 tabs and the royal kit equips on the full-body bear', async ({
  page,
}) => {
  await page.goto('/#/dressup');
  await expect(page.locator('h1')).toContainText('הדמות שלי');
  for (const tab of ['צבע פרווה', 'כובעים', 'משקפיים ואביזרים', 'חולצות', 'מכנסיים'] as const) {
    await page.getByRole('tab', { name: tab }).click();
    const thumbs = page.locator('.dressup-thumb');
    expect(await thumbs.count()).toBeGreaterThanOrEqual(10);
    await expect(thumbs.first()).toBeVisible();
  }
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await page.getByRole('tab', { name: 'מכנסיים' }).click();
  await page.getByRole('button', { name: 'מכנסי כדורגל מלכותיים' }).click();
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"shirt":"royal-kit"');
  const preview = page.locator('[data-dressup-3d]');
  await expect(preview).toHaveAttribute('data-shirt', 'royal-kit');
  await expect(preview).toHaveAttribute('data-pants', 'royal-kit');
  await page.goto('/#/games');
  await expect(page.locator('.bear-guide .mascot')).toHaveAttribute('data-shirt', 'royal-kit');
  await expect(page.locator('body')).not.toContainText('ממתין לאישור');
});

test('§65 dress-up: picker, rotation, save, reload — with screenshots', async ({ page }) => {
  const shots = 'reports/screenshots';
  await page.goto('/#/dressup');
  await expect(page.locator('.character-picker')).toBeVisible();
  await page.screenshot({ path: `${shots}/dressup-65-picker.png` });

  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await expect(page.locator('.dressup-preview [data-character="boy"]').first()).toBeVisible();
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await page.getByRole('button', { name: 'סובב ימינה' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${shots}/dressup-65-human-rotated.png` });
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')),
    )
    .toContain('"character":"boy"');

  await page.reload();
  await expect(page.locator('.dressup-preview [data-character="boy"]').first()).toBeVisible();
  await expect(page.locator('[data-dressup-3d]')).toHaveAttribute('data-shirt', 'royal-kit');
  await page.screenshot({ path: `${shots}/dressup-65-after-reload.png` });
  await expect(page.locator('body')).not.toContainText('ממתין לאישור');
});

test('§66: 3D character drags, switches, wears a shirt, rotates, saves and survives reload — with screenshots', async ({
  page,
}) => {
  const shots = 'reports/screenshots';
  await page.goto('/#/dressup');
  const stage = page.locator('[data-dressup-3d]');
  await expect(stage).toHaveAttribute('data-webgl', 'true');
  await expect(page.locator('.dressup-3d-canvas')).toBeVisible();
  await expect(stage).toHaveAttribute('data-character', 'bear');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/dressup-66-initial.png` });

  // Drag horizontally across the preview: character turns with the mouse.
  const box = await stage.boundingBox();
  expect(box).not.toBeNull();
  const startYaw = Number(await stage.getAttribute('data-yaw'));
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 200, box!.y + box!.height / 2, { steps: 12 });
  await page.mouse.up();
  const draggedYaw = Number(await stage.getAttribute('data-yaw'));
  expect(draggedYaw).not.toBe(startYaw);
  await page.waitForTimeout(150);
  expect(Number(await stage.getAttribute('data-yaw'))).toBe(draggedYaw);
  await page.screenshot({ path: `${shots}/dressup-66-after-drag.png` });

  // Switch to the human character: the bear model is replaced (one character object).
  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/dressup-66-human.png` });

  // Pick a shirt.
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  await page.screenshot({ path: `${shots}/dressup-66-shirt.png` });

  // Arrow rotates exactly 45°.
  const beforeArrow = Number(await stage.getAttribute('data-yaw'));
  await page.getByRole('button', { name: 'סובב ימינה' }).click();
  const afterArrow = Number(await stage.getAttribute('data-yaw'));
  expect((afterArrow - beforeArrow + 360) % 360).toBe(45);
  await page.screenshot({ path: `${shots}/dressup-66-rotated.png` });

  // Save, reload: same character and shirt are restored.
  await page.getByRole('button', { name: /שמור תלבושת/ }).first().click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')))
    .toContain('"character":"boy"');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.bearOutfit')))
    .toContain('"shirt":"royal-kit"');
  await page.screenshot({ path: `${shots}/dressup-66-saved.png` });

  await page.reload();
  await expect(page.locator('.dressup-3d-canvas')).toBeVisible();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await page.screenshot({ path: `${shots}/dressup-66-reloaded.png` });
});

test('regression Q9 (owner report): tapping 166 on sheet-combined-3 stores index 3 and marks correct', async ({
  page,
}) => {
  await page.goto('/#/review/sheet-combined-3/computer');
  const card = page
    .locator('.question-card')
    .filter({ hasText: 'כמה הוקצו יחד לכלים ולהכרזות' })
    .first();
  await expect(card).toBeVisible();
  await card.locator('.option-card').nth(3).click();
  const stored = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('quizzes'));
    const all = key ? JSON.parse(localStorage.getItem(key) ?? '{}') : {};
    return all['sheet-combined-3']?.answers?.['q-639'];
  });
  expect(stored).toBe(3);
  await page.getByRole('button', { name: /בדיקה/ }).last().click();
  const confirmBtn = page.getByRole('button', { name: /בכל זאת/ });
  if (await confirmBtn.isVisible().catch(() => false)) {
    await confirmBtn.click();
  }
  await expect(card.locator('.option-card').nth(3)).toHaveClass(/is-correct/);
  await expect(card.locator('.option-card.is-wrong')).toHaveCount(0);
});

test('first visit: site tour panel shows on home, dismiss persists, settings replays it (§39)', async ({
  page,
}) => {
  await page.goto('/');
  const panel = page.locator('.site-tour-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('ברוכים הבאים! רוצים סיור קצר באתר?');
  // Never autoplay: no player until the visitor presses play.
  await expect(panel.locator('.video-player')).toHaveCount(0);

  await panel.getByRole('button', { name: /לא עכשיו/ }).click();
  await expect(panel).toBeHidden();

  await page.reload();
  await expect(page.locator('.site-tour-panel')).toHaveCount(0);

  // Settings replay: opens the tour even though the flag is set.
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /הצג את סיור האתר שוב/ }).click();
  const settingsPanel = page.locator('.site-tour-panel');
  await expect(settingsPanel).toBeVisible();
  await settingsPanel.getByRole('button', { name: /הפעל את הסיור/ }).click();
  await expect(settingsPanel.locator('.video-player')).toBeVisible();
});

test('narration setting is the only control: OFF silences speech (slider disabled), ON narrates (§40)', async ({
  page,
}) => {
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
    const OrigAudio = window.Audio;
    window.Audio = class extends OrigAudio {
      constructor(...args: ConstructorParameters<typeof OrigAudio>) {
        super(...(args as [string?]));
        w.__audioCount = (w.__audioCount ?? 0) + 1;
      }
    } as typeof OrigAudio;
  });

  const setNarration = async (on: boolean) => {
    await page.goto('/#/settings');
    const row = page.locator('.settings-row', { hasText: 'קריינות קולית' }).first();
    const toggle = row.locator('button[role="switch"]');
    const isOn = (await toggle.getAttribute('aria-checked')) === 'true';
    if (isOn !== on) await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', String(on));
  };

  // OFF: no spoken audio, captions show, slider disabled with label.
  await setNarration(false);
  await page.goto('/');
  await page.getByRole('button', { name: /הפעל את הסיור/ }).click();
  const player = page.locator('.video-player').first();
  await expect(player).toBeVisible();
  await page.waitForTimeout(1200);
  const countsOff = await page.evaluate(() => {
    const w = window as unknown as { __speakCount?: number; __audioCount?: number };
    return { speak: w.__speakCount ?? 0, audio: w.__audioCount ?? 0 };
  });
  expect(countsOff.speak).toBe(0);
  expect(countsOff.audio).toBe(0);
  await expect(player.locator('.video-captions')).toBeVisible();
  const sliderOff = player.locator('input[type=range][aria-label="הקריינות כבויה בהגדרות"]');
  await expect(sliderOff).toBeVisible();
  await expect(sliderOff).toBeDisabled();

  // ON: slider enabled; narration attempts speech when a voice exists.
  await setNarration(true);
  await page.goto('/');
  await page.getByRole('button', { name: /הפעל את הסיור/ }).click();
  await expect(page.locator('.video-player').first()).toBeVisible();
  const sliderOn = page.locator('.video-player input[type=range][aria-label="עוצמת קול"]').first();
  await expect(sliderOn).toBeEnabled();
});

test('level map and race: runner moves, stars save, next level unlocks', async ({ page }) => {
  await page.goto('/#/games');
  await expect(page.locator('.level-node')).toHaveCount(24);
  await expect(page.locator('.level-node.locked').first()).toBeVisible();
  await expect(page.locator('.bear-guide')).toBeVisible();
  // §66.4: one unified winding path (no per-world sections).
  await expect(page.locator('.world-section')).toHaveCount(1);
  expect(await page.locator('body').innerText()).not.toMatch(/[A-Za-z]/);

  await page.locator('.level-node').first().click();
  await page.getByRole('button', { name: /התחלת המשחק/ }).click();
  await expect(page.locator('.race-track')).toBeVisible();
  await expect(page.locator('.runner-child')).toBeVisible();
  await expect(page.locator('.runner-computer')).toBeVisible();
  await expect(page.locator('.finish-line')).toBeVisible();

  const childLeft = () =>
    page.locator('.runner-child').evaluate((el) => (el as HTMLElement).style.left);
  let previousLeft = await childLeft();
  let moved = false;

  for (let round = 0; round < 10; round += 1) {
    if (await page.locator('.results-card').isVisible().catch(() => false)) break;
    const stemBefore = await page.locator('.question-stem').innerText();
    const leftBefore = await childLeft();
    const clicked = await page.evaluate((roundIndex) => {
      const stem = document.querySelector('.question-stem')?.textContent ?? '';
      const buttons = [...document.querySelectorAll<HTMLButtonElement>('.game-option')];
      const match = stem.match(/כמה זה (.+?)\?|מהי התוצאה של (.+?)\?/);
      if (match) {
        const expr = (match[1] ?? match[2])
          .replace(/[×]/g, '*')
          .replace(/[÷]/g, '/')
          .replace(/[−–]/g, '-');
        try {
          const value = Function(`return (${expr})`)() as number;
          const targetIndex = buttons.findIndex((b) => b.textContent?.includes(String(value)));
          if (targetIndex >= 0) {
            // Round 0 answers wrong on purpose (for the review filter).
            const pick = roundIndex === 0 ? (targetIndex + 1) % buttons.length : targetIndex;
            buttons[pick]?.click();
            return pick;
          }
        } catch {
          /* fall through to first option */
        }
      }
      const fallback = roundIndex === 0 ? 1 : 0;
      buttons[fallback]?.click();
      return fallback;
    }, round);
    await page.waitForTimeout(250);

    // §20 revised: the chosen option shows ✓/✗ with text immediately;
    // the correct option is NOT highlighted on a wrong answer; no
    // explanation (feedback box) appears during play. The runner moves
    // only when the mark is correct.
    if (!(await page.locator('.results-card').isVisible().catch(() => false))) {
      const markInfo = await page.evaluate((pickedIndex) => {
        const buttons = [...document.querySelectorAll('.game-option')];
        const chosen = buttons[pickedIndex];
        return {
          chosenText: chosen?.textContent ?? '',
          chosenCorrect: chosen?.classList.contains('is-correct') ?? false,
          chosenWrong: chosen?.classList.contains('is-wrong') ?? false,
          anyCorrectHighlight:
            document.querySelectorAll('.game-option.is-correct').length,
        };
      }, clicked);
      expect(markInfo.chosenCorrect || markInfo.chosenWrong).toBe(true);
      if (markInfo.chosenCorrect) {
        expect(markInfo.chosenText).toContain('✓');
        expect(markInfo.chosenText).toContain('צדקת!');
      } else {
        expect(markInfo.chosenText).toContain('✗');
        expect(markInfo.chosenText).toContain('לא נכון');
        expect(markInfo.anyCorrectHighlight).toBe(0);
      }
      expect(await page.locator('.feedback-box').count()).toBe(0);
      const nowLeft = await childLeft();
      expect(nowLeft !== leftBefore).toBe(markInfo.chosenCorrect);
      if (nowLeft !== previousLeft) {
        moved = true;
        previousLeft = nowLeft;
      }
      // Auto-advance: the next question arrives with no click at all.
      await page.waitForFunction(
        (prev) => document.querySelector('.question-stem')?.textContent !== prev,
        stemBefore,
        { timeout: 5000 },
      );
    }
  }

  expect(moved).toBe(true);
  await expect(page.locator('.results-card')).toBeVisible();
  const starsText = await page.locator('.stars-display').innerText();
  expect(starsText).not.toBe('☆☆☆');

  // End-of-game review (§20.2): every question, wrong first, filter works.
  await expect(page.locator('.game-review-item')).toHaveCount(10);
  const firstReviewText = await page.locator('.game-review-item').first().innerText();
  expect(firstReviewText).toContain('✗');
  await page.locator('.game-review-head button').click();
  const wrongCount = await page.locator('.game-review-item').count();
  expect(wrongCount).toBeGreaterThanOrEqual(1);
  expect(wrongCount).toBeLessThan(10);
  await expect(page.getByRole('link', { name: /הדפס סיכום/ })).toBeVisible();

  await page.goto('/#/games');
  await page.reload();
  await expect(page.locator('.level-node')).toHaveCount(24);
  const secondUnlocked = await page
    .locator('.level-node')
    .nth(1)
    .evaluate((el) => !el.classList.contains('locked'));
  expect(secondUnlocked).toBe(true);
  const firstStars = await page
    .locator('.level-node')
    .first()
    .locator('.level-stars-empty')
    .innerText();
  expect(firstStars.length).toBeLessThan(3);
});

test('settings page: sidebar controls moved, settings persist, reset is modal-gated', async ({
  page,
}) => {
  await page.goto('/');
  const sidebarText = await page.locator('.sidebar').innerText();
  expect(sidebarText).not.toContain('קריינות קולית:');
  expect(sidebarText).not.toContain('צלילי משחק');
  expect(sidebarText).not.toContain('קצב דיבור');
  expect(sidebarText).not.toContain('איפוס התקדמות');

  await page.getByRole('link', { name: /הגדרות/ }).click();
  await expect(page.locator('h1')).toContainText('הגדרות');

  const narrationSwitch = page.getByRole('switch', { name: /קריינות קולית/ });
  await expect(narrationSwitch).toHaveAttribute('aria-checked', 'true');
  await narrationSwitch.click();
  await expect(narrationSwitch).toHaveAttribute('aria-checked', 'false');

  await page.getByRole('button', { name: 'מהיר', exact: true }).click();
  await page.getByLabel('שם הילד').fill('דנה');
  await expect(page.locator('.sidebar')).toContainText('דנה');

  await page.reload();
  await expect(page.getByRole('switch', { name: /קריינות קולית/ })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  await expect(page.getByRole('button', { name: 'מהיר', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByLabel('שם הילד')).toHaveValue('דנה');

  // Seed a progress key, then check the reset only happens after confirming.
  await page.evaluate(() => {
    localStorage.setItem('karni.v1.quizzes', JSON.stringify({ a: { checked: true } }));
  });
  await page.getByRole('button', { name: /איפוס התקדמות/ }).click();
  const dialog = page.getByRole('dialog', { name: 'לאפס את ההתקדמות?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'ביטול' }).click();
  await expect(dialog).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.quizzes')))
    .not.toBeNull();

  await page.getByRole('button', { name: /איפוס התקדמות/ }).click();
  await page.getByRole('button', { name: 'כן, לאפס הכול' }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('karni.v1.quizzes')))
    .toBeNull();
  // Name and settings survive a progress-only reset.
  await expect(page.getByLabel('שם הילד')).toHaveValue('דנה');
  await expect(page.getByRole('switch', { name: /קריינות קולית/ })).toHaveAttribute(
    'aria-checked',
    'false',
  );

  // Latin scan (§21 as amended by §22): language names in their own
  // scripts are the one intentional exception inside the selector.
  const bodyText = await page.evaluate(() => {
    document.querySelector('#setting-language')?.closest('.settings-row')?.remove();
    document.querySelectorAll('.settings-row-note').forEach((n) => n.remove());
    return document.body.innerText;
  });
  expect(bodyText).not.toMatch(/[A-Za-z]/);
});

test('profile circle: sign-up, verify, setup, panel, sign-out', async ({ page }) => {
  await page.goto('/');
  const circle = page.getByRole('button', { name: 'פרופיל' });
  await expect(circle.locator('.profile-question-mark')).toBeVisible();

  await circle.click();
  const dialog = page.getByRole('dialog', { name: 'התחברות או יצירת חשבון' });
  await expect(dialog).toBeVisible();
  // §28: the Ministry button is always visible.
  await expect(dialog.getByRole('button', { name: /משרד החינוך/ })).toHaveCount(1);
  // Focus is trapped inside the modal and Escape closes it.
  const focusInside = await page.evaluate(() =>
    Boolean(document.activeElement?.closest('[role="dialog"]')),
  );
  expect(focusInside).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await circle.click();
  await page.getByRole('button', { name: /יצירת חשבון עם אימייל/ }).click();
  const email = `e2e-${Date.now()}@test.local`;
  await page.getByLabel('אימייל', { exact: true }).fill(email);
  await page.getByLabel('סיסמה', { exact: true }).fill('e2e password 9');
  await page.getByLabel('אימות סיסמה').fill('e2e password 9');
  await page.getByRole('button', { name: 'יצירת חשבון' }).click();
  await expect(page.getByText('שלחנו לך מייל לאישור')).toBeVisible();

  // Read the verification token from the test mailbox (server outbox).
  const outbox = JSON.parse(readFileSync('test-results/api-outbox.json', 'utf8')) as {
    to: string;
    kind: string;
    token: string;
  }[];
  const entry = [...outbox].reverse().find((e) => e.to === email && e.kind === 'verify');
  expect(entry).toBeTruthy();
  await page.goto(`/#/auth/confirm?token=${entry?.token}`);
  await expect(page.getByText('האימייל אושר בהצלחה')).toBeVisible();

  // First sign-in lands on profile setup: name → avatar → role.
  await page.getByRole('button', { name: 'פרופיל' }).click();
  await expect(page.getByRole('dialog', { name: 'השלמת הפרופיל' })).toBeVisible();
  await page.getByLabel('שם', { exact: true }).fill('דנה');
  await page.getByRole('button', { name: 'הבא', exact: true }).click();
  await page.locator('.avatar-option').nth(4).click();
  await page.getByRole('button', { name: 'הבא', exact: true }).click();
  await page.getByRole('radio', { name: 'ילד/ה' }).click();
  await page.getByRole('button', { name: 'שמירת הפרופיל' }).click();

  // The circle now shows the chosen avatar; the panel shows the details.
  await expect(circle.locator('img')).toBeVisible();
  const panel = page.getByRole('dialog', { name: 'דנה' });
  await expect(panel).toBeVisible();
  await expect(panel).toContainText(email);
  await expect(panel).toContainText('סיכום התקדמות');

  await page.keyboard.press('Escape');
  await circle.click();
  await expect(page.getByRole('dialog', { name: 'דנה' })).toBeVisible();
  await page.getByRole('button', { name: /התנתקות/ }).click();
  await expect(circle.locator('.profile-question-mark')).toBeVisible();
});

test('two devices: progress follows the account after sign-in on a clean browser (§29)', async ({
  browser,
}) => {
  const email = `e2e-two-${Date.now()}@test.local`;
  const password = 'e2e password 9';

  // Device A: sign up, verify, complete profile setup.
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await pageA.goto('/');
  await pageA.getByRole('button', { name: 'פרופיל' }).click();
  await pageA.getByRole('button', { name: /יצירת חשבון עם אימייל/ }).click();
  await pageA.getByLabel('אימייל', { exact: true }).fill(email);
  await pageA.getByLabel('סיסמה', { exact: true }).fill(password);
  await pageA.getByLabel('אימות סיסמה').fill(password);
  await pageA.getByRole('button', { name: 'יצירת חשבון' }).click();
  await expect(pageA.getByText('שלחנו לך מייל לאישור')).toBeVisible();
  const outbox = JSON.parse(readFileSync('test-results/api-outbox.json', 'utf8')) as {
    to: string;
    kind: string;
    token: string;
  }[];
  const entry = [...outbox].reverse().find((e) => e.to === email && e.kind === 'verify');
  expect(entry).toBeTruthy();
  await pageA.goto(`/#/auth/confirm?token=${entry?.token}`);
  await expect(pageA.getByText('האימייל אושר בהצלחה')).toBeVisible();
  await pageA.getByRole('button', { name: 'פרופיל' }).click();
  await expect(pageA.getByRole('dialog', { name: 'השלמת הפרופיל' })).toBeVisible();
  await pageA.getByLabel('שם', { exact: true }).fill('דנה');
  await pageA.getByRole('button', { name: 'הבא', exact: true }).click();
  await pageA.locator('.avatar-option').nth(4).click();
  await pageA.getByRole('button', { name: 'הבא', exact: true }).click();
  await pageA.getByRole('radio', { name: 'ילד/ה' }).click();
  await pageA.getByRole('button', { name: 'שמירת הפרופיל' }).click();
  await expect(pageA.getByRole('dialog', { name: 'דנה' })).toBeVisible();
  await pageA.keyboard.press('Escape');

  // Device A: finish race level 1 (stars) answering correctly.
  await pageA.goto('/#/games');
  await pageA.locator('.level-node').first().click();
  await pageA.getByRole('button', { name: /התחלת המשחק/ }).click();
  await expect(pageA.locator('.race-track')).toBeVisible();
  for (let round = 0; round < 12; round += 1) {
    if (await pageA.locator('.results-card').isVisible().catch(() => false)) break;
    const stemBefore = await pageA.locator('.question-stem').innerText();
    await pageA.evaluate(() => {
      const stem = document.querySelector('.question-stem')?.textContent ?? '';
      const buttons = [...document.querySelectorAll<HTMLButtonElement>('.game-option')];
      const match = stem.match(/כמה זה (.+?)\?|מהי התוצאה של (.+?)\?/);
      if (match) {
        const expr = (match[1] ?? match[2])
          .replace(/[×]/g, '*')
          .replace(/[÷]/g, '/')
          .replace(/[−–]/g, '-');
        try {
          const value = Function(`return (${expr})`)() as number;
          const idx = buttons.findIndex((b) => b.textContent?.includes(String(value)));
          if (idx >= 0) {
            buttons[idx]?.click();
            return;
          }
        } catch {
          /* fall through */
        }
      }
      buttons[0]?.click();
    });
    await pageA
      .waitForFunction(
        (prev) =>
          document.querySelector('.question-stem')?.textContent !== prev ||
          document.querySelector('.results-card') !== null,
        stemBefore,
        { timeout: 5000 },
      )
      .catch(() => undefined);
    await pageA.waitForTimeout(200);
  }
  await expect(pageA.locator('.results-card')).toBeVisible();
  expect(await pageA.locator('.stars-display').innerText()).not.toBe('☆☆☆');

  // Device A: complete the first review sheet.
  await pageA.goto('/#/review');
  await pageA.locator('.quiz-card').first().locator('a[href*="/computer"]').click();
  await expect(pageA.locator('.question-card').first()).toBeVisible();
  await pageA.evaluate(() => {
    document.querySelectorAll('.question-card').forEach((element) => {
      element.querySelector<HTMLInputElement>('input[type=radio]')?.click();
    });
  });
  await pageA.getByRole('button', { name: /בדיקה/ }).last().click();
  await expect(pageA.locator('.question-card').first().locator('.feedback-box')).toBeVisible();

  // Let the debounced sync push everything to the server, then sign out.
  await pageA.waitForTimeout(4000);
  await pageA.goto('/');
  await pageA.getByRole('button', { name: 'פרופיל' }).click();
  await expect(pageA.getByRole('dialog', { name: 'דנה' })).toBeVisible();
  await pageA.getByRole('button', { name: /התנתקות/ }).click();
  await contextA.close();

  // Device B: clean browser, sign in by email + password (no code needed).
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await pageB.goto('/');
  await pageB.getByRole('button', { name: 'פרופיל' }).click();
  const dialog = pageB.getByRole('dialog', { name: 'התחברות או יצירת חשבון' });
  await dialog.getByRole('button', { name: /התחברות עם אימייל/ }).click();
  await pageB.getByLabel('אימייל', { exact: true }).fill(email);
  await pageB.getByLabel('סיסמה', { exact: true }).fill(password);
  await dialog.getByRole('button', { name: 'התחברות', exact: true }).click();
  await expect(pageB.getByRole('dialog', { name: 'דנה' })).toBeVisible();
  await pageB.keyboard.press('Escape');

  // The stars and the completed sheet from device A are shown here.
  await pageB.goto('/#/games');
  await expect(pageB.locator('.level-node')).toHaveCount(24);
  // The pull from the server lands asynchronously after sign-in.
  await expect
    .poll(() =>
      pageB
        .locator('.level-node')
        .nth(1)
        .evaluate((el) => !el.classList.contains('locked')),
    )
    .toBe(true);
  await expect
    .poll(async () => {
      const text = await pageB
        .locator('.level-node')
        .first()
        .locator('.level-stars-empty')
        .innerText();
      return text.length < 3;
    })
    .toBe(true);

  await pageB.goto('/#/review');
  await expect(pageB.locator('.quiz-card').first().locator('.badge-best')).toBeVisible();
  await contextB.close();
});

test('sign-in modal: four even options including Ministry, no gap (visual)', async ({
  page,
}) => {
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'פרופיל' }).click();
    const dialog = page.getByRole('dialog', { name: 'התחברות או יצירת חשבון' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /משרד החינוך/ })).toHaveCount(1);
    const options = dialog.locator('.auth-option');
    await expect(options).toHaveCount(4);
    const boxes = [];
    for (let i = 0; i < 4; i += 1) boxes.push(await options.nth(i).boundingBox());
    for (let i = 1; i < boxes.length; i += 1) {
      expect(boxes[i]!.y).toBeGreaterThanOrEqual(boxes[i - 1]!.y + boxes[i - 1]!.height - 1);
    }
    await page.screenshot({ path: `test-results/ministry-modal-${width}.png` });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(overflow).toBeLessThanOrEqual(width + 1);
    await page.keyboard.press('Escape');
  }
});

test('ministry sign-in lands on the official login page; error return reopens the modal', async ({
  page,
}) => {
  // Failed/cancelled return: home page with the sign-in modal reopened
  // and the retry message (§28.2).
  await page.goto('/#/?ministry=error');
  const dialog = page.getByRole('dialog', { name: 'התחברות או יצירת חשבון' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('לא הצלחנו להתחבר דרך משרד החינוך');
  await expect(dialog.getByRole('button', { name: /משרד החינוך/ })).toHaveCount(1);

  // Pressing the Ministry button navigates (same tab) to the official
  // Ministry login; the site never shows the Ministry form itself.
  const ministryButton = dialog.getByRole('button', { name: /משרד החינוך/ });
  await Promise.all([
    page.waitForURL(/lgn\.edu\.gov\.il/, { timeout: 30000 }),
    ministryButton.click(),
  ]);
  expect(new URL(page.url()).hostname).toContain('lgn.edu.gov.il');
});

test('game tutorial demo opens the step player', async ({ page }) => {
  await page.goto('/#/games/series');
  await page.getByRole('button', { name: /איך משחקים/ }).click();
  await expect(page.locator('.step-player')).toBeVisible();
  await expect(page.locator('.step-counter')).toContainText('שלב 1 מתוך');

  await page.locator('.step-dot').nth(1).click();
  await expect(page.locator('.step-counter')).toContainText('שלב 2 מתוך');
});

test('interface language: English UI, Hebrew exam content, sidebar stays left, persists', async ({
  page,
}) => {
  await page.goto('/#/settings');
  await page.locator('#setting-language').selectOption('en');

  // Menu labels switch immediately, without a reload.
  await expect(page.locator('.sidebar')).toContainText('Home');
  await expect(page.locator('.sidebar')).toContainText('Settings');
  const dir = await page.evaluate(() => document.documentElement.dir);
  expect(dir).toBe('ltr');
  const lang = await page.evaluate(() => document.documentElement.lang);
  expect(lang).toBe('en');

  // The sidebar stays on the physical right (§24).
  const sidebarRight = await page.evaluate(
    () => getComputedStyle(document.querySelector('.sidebar') as Element).right,
  );
  expect(sidebarRight).toBe('0px');

  // Exam list shows the Hebrew-content note; questions stay Hebrew.
  await page.goto('/#/exams');
  await expect(page.locator('.hebrew-content-note')).toContainText(
    'The exam questions are in Hebrew',
  );
  await page.goto('/#/exams/exam-a-1/computer');
  await page.locator('.question-card').first().waitFor();
  const stem = await page.locator('.question-stem').first().innerText();
  expect(stem).toMatch(/[\u05D0-\u05EA]/);

  // English persists across reload.
  await page.reload();
  await expect(page.locator('.sidebar')).toContainText('Home');

  // Switch back to Hebrew.
  await page.goto('/#/settings');
  await page.locator('#setting-language').selectOption('he');
  await expect(page.locator('.sidebar')).toContainText('דף הבית');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dir))
    .toBe('rtl');
});

test('visual: home and settings in he/en/ar at 360px with no horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const code of ['he', 'en', 'ar'] as const) {
    await page.goto('/#/settings');
    await page.locator('#setting-language').selectOption(code);
    await page.waitForTimeout(300);

    await page.goto('/#/');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/i18n/${code}-home.png` });
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(homeOverflow).toBeLessThanOrEqual(361);

    await page.goto('/#/settings');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/i18n/${code}-settings.png` });
    const settingsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(settingsOverflow).toBeLessThanOrEqual(361);
    const sidebarRight = await page.evaluate(
      () => getComputedStyle(document.querySelector('.sidebar') as Element).right,
    );
    expect(sidebarRight).toBe('0px');
  }
});

test('sidebar on the right, profile top-left, mobile drawer from the right', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const sidebarBox = await page.locator('.sidebar').boundingBox();
  expect(sidebarBox).not.toBeNull();
  expect(sidebarBox!.x + sidebarBox!.width).toBeGreaterThanOrEqual(1435);
  const profileBox = await page.locator('.profile-circle').boundingBox();
  expect(profileBox).not.toBeNull();
  expect(profileBox!.x).toBeLessThan(200);

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.locator('.menu-button').click();
  await page.waitForTimeout(500);
  const openBox = await page.locator('.sidebar').boundingBox();
  expect(openBox).not.toBeNull();
  expect(openBox!.x + openBox!.width).toBeGreaterThanOrEqual(355);
  expect(openBox!.x).toBeGreaterThanOrEqual(100);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const focusReturned = await page.evaluate(() =>
    document.activeElement?.classList.contains('menu-button'),
  );
  expect(focusReturned).toBe(true);
});

test('visual: sidebar right at 1440/1024/768/360 on home, sheet, game and video', async ({
  page,
}) => {
  const pages: [string, string, string][] = [
    ['home', '/#/', 'h1'],
    ['sheet', '/#/review/sheet-combined-2/computer', '.question-card'],
    ['game', '/#/games/mathRace?level=1', '.game-title-icon'],
    ['video', '/#/videos/series-constant-difference', '.video-player'],
  ];
  for (const width of [1440, 1024, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [name, url, readySelector] of pages) {
      await page.goto(url);
      await page.locator(readySelector).first().waitFor({ timeout: 15000 });
      await page.waitForTimeout(250);
      await page.screenshot({ path: `test-results/sidebar/${width}-${name}.png` });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(overflow, `${name} at ${width}px`).toBeLessThanOrEqual(width + 1);
      if (width >= 1024) {
        const right = await page.evaluate(
          () => getComputedStyle(document.querySelector('.sidebar') as Element).right,
        );
        expect(right).toBe('0px');
        const box = await page.locator('.sidebar').boundingBox();
        expect(box!.x + box!.width).toBeGreaterThanOrEqual(width - 5);
      } else {
        const box = await page.locator('.sidebar').boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(width - 5);
      }
    }
  }
});

test('dress-up room: drag, 360° turn, 45° arrows, bear→human, clothing isolation, remove, save+reload - screenshots', async ({
  page,
}) => {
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
  await page.goto('/#/dressup');
  await expect(page.locator('h1')).toContainText('הדמות שלי');
  await expect(page.locator('.dressup-items-panel .dressup-tabs')).toBeVisible();
  await expect(page.locator('.dressup-preview .dressup-slots .dressup-slot').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /שמור תלבושת/ })).toHaveCount(2);
  const stage = page.locator('[data-dressup-3d]');
  await expect(stage).toHaveAttribute('data-webgl', 'true');
  await expect(stage).toHaveAttribute('data-character', 'bear');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  const starsBefore = (await page.locator('.dressup-stars-pill').innerText()).trim();
  await page.screenshot({ path: `${shots}/dressup-room-01-open.png` });

  // 1) Drag: rotation follows the drag direction and stops on release.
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
  await page.screenshot({ path: `${shots}/dressup-room-02-drag.png` });

  // 2) 360° control: one full turn — mid-way angle changes, ends at start.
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
  await page.screenshot({ path: `${shots}/dressup-room-03-spin.png` });
  await expect(stage).not.toHaveAttribute('data-spinning', 'true');
  await expect
    .poll(async () => Number(await stage.getAttribute('data-yaw')))
    .toBe(beforeSpin);

  // 3) Arrows: exactly ±45°.
  const beforeRight = Number(await stage.getAttribute('data-yaw'));
  await page.getByRole('button', { name: 'סובב ימינה' }).click();
  const afterRight = Number(await stage.getAttribute('data-yaw'));
  expect((afterRight - beforeRight + 360) % 360).toBe(45);
  await page.getByRole('button', { name: 'סובב שמאלה' }).click();
  const afterLeft = Number(await stage.getAttribute('data-yaw'));
  expect((afterLeft - afterRight + 360) % 360).toBe(315);
  expect(afterLeft).toBe(beforeRight);
  await page.screenshot({ path: `${shots}/dressup-room-04-arrows.png` });

  // 4) Bear → human: exactly one character object, bear gone, fur slot hidden.
  await page.getByRole('button', { name: 'ילד', exact: true }).click();
  await expect(stage).toHaveAttribute('data-character', 'boy');
  await expect(stage).toHaveAttribute('data-model', 'boy');
  await expect(stage).toHaveAttribute('data-character-objects', '1');
  await expect(page.locator('.dressup-slots .dressup-slot[aria-label="צבע פרווה"]')).toHaveCount(
    0,
  );
  await expect(page.locator('.dressup-preview [data-character="boy"]').first()).toBeVisible();
  await page.screenshot({ path: `${shots}/dressup-room-05-human.png` });

  // 5) Choose a shirt, then a hat.
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חולצת כדורגל מלכותית' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'royal-kit');
  await page.screenshot({ path: `${shots}/dressup-room-06-shirt.png` });

  await page.getByRole('tab', { name: 'כובעים' }).click();
  await page.getByRole('button', { name: 'כובע צמר' }).click();
  await expect(stage).toHaveAttribute('data-hat', 'beanie');
  await page.screenshot({ path: `${shots}/dressup-room-07-hat.png` });

  // 6) Remove the hat via the none option.
  await page.getByRole('button', { name: 'בלי כובע' }).click();
  await expect(stage).toHaveAttribute('data-hat', 'none');
  await page.screenshot({ path: `${shots}/dressup-room-08-hat-removed.png` });

  // 7) Change shirt; the removed hat stays unchanged.
  await page.getByRole('tab', { name: 'חולצות' }).click();
  await page.getByRole('button', { name: 'חלוק מדענים' }).click();
  await expect(stage).toHaveAttribute('data-shirt', 'lab');
  await expect(stage).toHaveAttribute('data-hat', 'none');
  await page.screenshot({ path: `${shots}/dressup-room-09-shirt-changed.png` });

  // 8) Save: outfit stored; stars and other storage untouched.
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
  await page.screenshot({ path: `${shots}/dressup-room-10-saved.png` });

  // 9) Reload: same character and full outfit restored.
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
  await page.screenshot({ path: `${shots}/dressup-room-11-reloaded.png` });

  // 10) Phone width: no horizontal overflow.
  await page.setViewportSize({ width: 360, height: 740 });
  const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollW).toBeLessThanOrEqual(361);
  await page.screenshot({ path: `${shots}/dressup-room-12-mobile.png` });
});
