import { passages, questions, quizzes } from '../src/data/content';

const sheets = quizzes.filter((q) => q.kind === 'review');
const exams = quizzes.filter((q) => q.kind === 'exam');
const byLevel = (level: number) =>
  sheets.filter((q) => q.level === level).length;

console.log(`Passages: ${passages.length}`);
console.log(`Questions: ${questions.length}`);
console.log(
  `Combined review sheets: ${sheets.length} (level1=${byLevel(1)}, level2=${byLevel(2)}, level3=${byLevel(3)})`,
);
console.log(`Exams: ${exams.length}`);
for (const exam of exams) {
  console.log(`  ${exam.id}: ${exam.questionIds.length} questions`);
}
const balance = [0, 0, 0, 0];
for (const q of questions) balance[q.correctIndex] += 1;
console.log(`correctIndex balance: ${balance.join(', ')}`);
const total = questions.length || 1;
console.log(
  `correctIndex %: ${balance.map((n) => Math.round((n / total) * 100)).join(', ')}`,
);
