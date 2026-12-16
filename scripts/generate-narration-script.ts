import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { videos } from '../src/data/videos';

/**
 * Generates scripts/build-narration.md — the recording script listing every
 * presenter scene narration line and the mp3 path it should be saved to.
 * Run with: npm run narration:script
 */
const presenterVideos = videos.filter(
  (video) => video.source.type === 'builtin' && video.format === 'presenter',
);

const lines: string[] = [
  '# תסריט הקלטת קריינות לסרטוני המגיש',
  '',
  'כל שורה ברשימה היא משפט הקריינות של סצנה אחת בסרטון מגיש (הדובי ליד השקופית).',
  'מקליטים כל שורה בקובץ נפרד ושומרים אותו בנתיב שרשום לידה:',
  '',
  '`public/audio/<מזהה הסרטון>/<מזהה הסצנה>.mp3`',
  '',
  'אחרי שמניחים את הקבצים בתיקיות, מריצים:',
  '',
  '```text',
  'npm run narration:manifest',
  '```',
  '',
  'הפקודה בונה את `src/data/narrationManifest.ts` עם הכתובת והמשך של כל קובץ,',
  'והנגן משתמש בהקלטה במקום בקול המכשיר. בלי קבצים הסרטונים עדיין עובדים:',
  'הנגן עובר לקול העברי של המכשיר, ואם אין כזה — הכיתוב בדובי ובשורת הכתוביות',
  'מתקדם בקצב קריאה.',
  '',
  `סך הכול ${presenterVideos.length} סרטוני מגיש.`,
  '',
];

for (const video of presenterVideos) {
  lines.push(`## ${video.title} (${video.id})`, '');
  video.scenes.forEach((scene, index) => {
    const sceneId = scene.id ?? `${video.id}-sc${String(index + 1).padStart(2, '0')}`;
    const narration = scene.narration ?? scene.caption;
    lines.push(
      `- \`public/audio/${video.id}/${sceneId}.mp3\` — ${narration}`,
    );
  });
  lines.push('');
}

const outPath = join(process.cwd(), 'scripts', 'build-narration.md');
writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Wrote ${outPath} (${presenterVideos.length} presenter videos)`);
