import { expect, test } from '@playwright/test';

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
