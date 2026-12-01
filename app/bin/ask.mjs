#!/usr/bin/env node
// Очередь вопросов для пользователя (не блокирует ран).
//   node app/bin/ask.mjs --id <vacancy_id> --question "..." [--field "..."] [--options "A|B|C"] [--kind info|confirm_send]
// Вопрос попадает в app/queue/questions.json, вакансия переводится в needs_input (кроме kind=confirm_send).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILE = path.join(ROOT, 'app', 'queue', 'questions.json');
const a = process.argv.slice(2);
const g = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : ''; };

if (!g('id') || !g('question')) { console.error('Нужно --id и --question'); process.exit(1); }

fs.mkdirSync(path.dirname(FILE), { recursive: true });
let list = [];
try { list = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* пустая очередь */ }

const q = {
  qid: 'q' + Date.now().toString(36),
  vacancy_id: g('id'),
  kind: g('kind') || 'info',
  question: g('question'),
  field: g('field'),
  options: g('options') ? g('options').split('|') : [],
  created: new Date().toISOString(),
  answer: null,
  answered: null,
};
list.push(q);
fs.writeFileSync(FILE, JSON.stringify(list, null, 2));

if (q.kind !== 'confirm_send') {
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'tracker', 'tracker.mjs'), 'update', '--id', q.vacancy_id,
      '--status', 'needs_input', '--notes', 'вопрос в очереди: ' + q.question.slice(0, 120)], { stdio: 'ignore' });
  } catch { /* вакансии может не быть, вопрос всё равно в очереди */ }
}
console.log('QUEUED ' + q.qid);
