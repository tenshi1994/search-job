#!/usr/bin/env node
// ATS-проверка готового CV против вакансии.
//   node cv/ats-check.mjs <папка вакансии | путь к cv.json> [--threshold 90] [--json]
// Берёт из папки: cv.json, vacancy.md и собранный PDF (текст читается из PDF так, как его видит парсер ATS).
// Код выхода: 0 = CV прошло порог, 1 = не прошло (список правок в отчёте), 2 = ошибка запуска.
//
// Ключевые слова вакансии = (термины из словаря, найденные в vacancy.md) + явный список из раздела
// "## ATS-ключевые слова" (по строке на термин, через запятую синонимы).
// Честные пробелы, которые мы не заявляем, выносятся в раздел "## ATS-исключения"
// ("- Go: язык, нет в профиле") и в расчёт не входят. Исключения видны в отчёте.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const thrIdx = args.indexOf('--threshold');
const input = args.find((a, i) => !a.startsWith('--') && !(thrIdx >= 0 && i === thrIdx + 1));
const THRESHOLD = thrIdx >= 0 ? Number(args[thrIdx + 1]) : 90;
const asJson = args.includes('--json');
if (!input) { console.error('Использование: node cv/ats-check.mjs <папка вакансии | cv.json> [--threshold 90] [--json]'); process.exit(2); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.resolve(input);
const dir = fs.statSync(target).isDirectory() ? target : path.dirname(target);
const cvPath = fs.statSync(target).isDirectory() ? path.join(dir, 'cv.json') : target;
const vacPath = path.join(dir, 'vacancy.md');
if (!fs.existsSync(cvPath)) { console.error(`Нет ${cvPath}`); process.exit(2); }
if (!fs.existsSync(vacPath)) { console.error(`Нет ${vacPath}: сначала создай vacancy.md`); process.exit(2); }

const cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'));
const vacancy = fs.readFileSync(vacPath, 'utf8');
const pdfPath = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.pdf')).map(f => path.join(dir, f))[0];
if (!pdfPath) { console.error('Нет PDF: сначала node cv/generate.mjs ' + cvPath); process.exit(2); }

// ---------- текст из PDF ----------
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
const data = new Uint8Array(fs.readFileSync(pdfPath));
const doc = await pdfjs.getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
let pdfText = '';
for (let i = 1; i <= doc.numPages; i++) {
  const page = await doc.getPage(i);
  const tc = await page.getTextContent();
  let line = '';
  for (const it of tc.items) { line += it.str; line += it.hasEOL ? '\n' : ' '; }
  pdfText += line + '\n';
}
const pages = doc.numPages;

// ---------- словарь технологий и синонимы ----------
// Группа = один навык; любой вариант засчитывается. Первый элемент — каноническое имя.
const GROUPS = [
  ['Node.js', 'nodejs', 'node js'], ['TypeScript', 'ts'], ['JavaScript', 'js', 'ecmascript', 'es6'],
  ['PHP'], ['Laravel'], ['Symfony'], ['Yii2', 'yii'], ['NestJS', 'nest.js'], ['Express', 'express.js', 'expressjs'],
  ['React', 'react.js', 'reactjs'], ['Next.js', 'nextjs'], ['Vue', 'vue.js', 'vuejs', 'vue 3'], ['Nuxt', 'nuxt.js'],
  ['Angular', 'angularjs'], ['jQuery'], ['HTML', 'html5'], ['CSS', 'css3'], ['SASS', 'scss'], ['Tailwind', 'tailwindcss'],
  ['PostgreSQL', 'postgres'], ['MySQL', 'mariadb'], ['MongoDB', 'mongo'], ['Redis'], ['Elasticsearch', 'elastic search', 'opensearch'],
  ['SQL'], ['NoSQL'], ['GraphQL'], ['REST API', 'restful', 'rest', 'rest apis', 'restful api'], ['gRPC'], ['WebSocket', 'websockets', 'socket.io'],
  ['Docker', 'docker compose', 'docker-compose'], ['Kubernetes', 'k8s'], ['AWS', 'amazon web services'], ['GCP', 'google cloud'], ['Azure'],
  ['CI/CD', 'ci cd', 'cicd', 'continuous integration', 'continuous delivery'], ['GitHub Actions'], ['GitLab CI', 'gitlab ci/cd'], ['Jenkins'],
  ['Git'], ['GitHub'], ['GitLab'], ['Linux'], ['Nginx'], ['Terraform'], ['Ansible'],
  ['RabbitMQ'], ['Kafka'], ['Microservices', 'microservice', 'микросервисы', 'микросервисная'], ['Prisma'], ['TypeORM'], ['Sequelize'], ['Eloquent'], ['Doctrine'],
  ['Jest'], ['PHPUnit'], ['Cypress'], ['Playwright'], ['Vitest'], ['TDD'], ['Unit testing', 'unit tests', 'unit-тесты', 'юнит-тесты'],
  ['Grafana'], ['Prometheus'], ['Sentry'], ['Datadog'], ['ELK'],
  ['Python'], ['Go', 'golang'], ['Java'], ['Kotlin'], ['C#', '.net', 'dotnet'], ['Ruby', 'rails', 'ruby on rails'], ['Rust'],
  ['Webpack'], ['Vite'], ['npm'], ['Composer'], ['Swagger', 'openapi'], ['OAuth', 'oauth2', 'jwt'],
  ['Stripe'], ['PayPal'], ['Shopify'], ['WordPress'], ['Chrome Extensions', 'chrome extension', 'browser extension'],
  ['Agile', 'scrum', 'kanban'], ['Jira'], ['Code review', 'code reviews', 'ревью кода', 'код-ревью'], ['Mentoring', 'менторинг', 'наставничество'],
  ['OOP', 'ООП'], ['SOLID'], ['Design patterns', 'паттерны проектирования'], ['DDD', 'domain-driven design'], ['Clean architecture'],
  ['LLM', 'llms'], ['OpenAI', 'chatgpt'], ['Claude', 'claude code'], ['Cursor'], ['RAG'], ['Prompt engineering'],
  ['Fullstack', 'full-stack', 'full stack', 'фуллстек'], ['Backend', 'back-end', 'back end', 'бэкенд', 'бекенд'], ['Frontend', 'front-end', 'front end', 'фронтенд'],
  ['Performance optimization', 'оптимизация производительности'], ['Caching', 'кэширование'], ['Queues', 'очереди', 'job queue'],
  ['English', 'английский'],
];

// ---------- нормализация и поиск ----------
const norm = s => s.toLowerCase().replace(/[‐‑–]/g, '-').replace(/\s+/g, ' ');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function has(text, variant) {
  const v = norm(variant).trim();
  if (!v) return false;
  const re = new RegExp(`(?<![\\p{L}\\p{N}+#])${esc(v)}(?![\\p{L}\\p{N}+#])`, 'iu');
  return re.test(text);
}
const hasAny = (text, variants) => variants.some(v => has(text, v));

// ---------- разбор vacancy.md ----------
function section(md, titleRe) {
  const m = md.split(/^## /m).slice(1).find(b => titleRe.test(b.split('\n')[0]));
  return m ? m.split('\n').slice(1).join('\n') : '';
}
const exclSec = section(vacancy, /^ATS-исключения/i);
const kwSec = section(vacancy, /^ATS-ключевые слова/i);
const vacancyBody = vacancy
  .split(/^## /m).filter(b => !/^(ATS-исключения|ATS-ключевые слова|Покрытие ключевых слов|Добавлено вне резюме)/i.test(b)).join('## ');
const vText = norm(vacancyBody);

const lineItems = sec => sec.split('\n').map(l => l.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean);
const excluded = lineItems(exclSec).map(l => {
  const [term, ...why] = l.split(':');
  return { term: term.trim(), why: why.join(':').trim() };
});
const excludedKeys = new Set(excluded.map(x => norm(x.term)));

// требуемые навыки: словарь + явные
const required = [];
const seen = new Set();
const add = (names, source) => {
  const key = norm(names[0]);
  if (seen.has(key)) return;
  seen.add(key);
  required.push({ name: names[0], variants: names, source });
};
for (const g of GROUPS) if (hasAny(vText, g)) add(g, 'vacancy');
for (const l of lineItems(kwSec)) {
  const names = l.split(',').map(s => s.trim()).filter(Boolean);
  if (names.length) {
    const grp = GROUPS.find(g => hasAny(norm(names.join(' ')), g.slice(0, 1)) || names.some(n => g.some(v => norm(v) === norm(n))));
    add(grp ? [...new Set([...names, ...grp])] : names, 'explicit');
  }
}
const isExcluded = r => r.variants.some(v => excludedKeys.has(norm(v)));
const counted = required.filter(r => !isExcluded(r));

// ---------- проверки текста PDF ----------
const text = norm(pdfText);
const expText = norm([
  ...(cv.experience || []).flatMap(x => [x.role, ...(x.bullets || []), ...(x.stack || [])]),
  ...(cv.projects || []).flatMap(p => [p.description, ...(p.bullets || []), ...(p.stack || [])]),
  cv.summary,
].filter(Boolean).join(' \n '));
const skillsText = norm((cv.skills || []).flatMap(s => s.items || []).join(' , '));

const missing = [], onlySkills = [], ok = [];
for (const r of counted) {
  if (!hasAny(text, r.variants)) missing.push(r);
  else if (!hasAny(expText, r.variants)) onlySkills.push(r);
  else ok.push(r);
}
const total = counted.length;
const coverage = total ? Math.round(((total - missing.length) / total) * 100) : 100;
// контекст: навык подтверждён в опыте/summary, а не только в списке навыков
const context = total ? Math.round((ok.length / total) * 100) : 100;

// ---------- структура ----------
const issues = []; // блокирующие
const warns = [];  // предупреждения
const isRu = cv.lang === 'ru';
const heads = isRu ? ['о себе', 'навыки', 'опыт работы', 'образование'] : ['summary', 'skills', 'experience', 'education'];
const upper = pdfText; // заголовки в PDF печатаются капсом (text-transform), ищем их как есть
let lastPos = -1;
for (const h of heads) {
  const pos = upper.indexOf(h.toUpperCase());
  if (pos < 0) issues.push(`нет стандартного заголовка секции «${h}»`);
  else { if (pos < lastPos) issues.push(`секция «${h}» идёт не в стандартном порядке`); lastPos = pos; }
}
if (pdfText.replace(/\s/g, '').length < 800) issues.push('в PDF почти нет текстового слоя (скан/картинка?)');
if (pages > 2) issues.push(`PDF ${pages} стр., нужно не больше 2`);
if (/—/.test(pdfText)) issues.push('в тексте есть «—» (в CV используем «·»)');
if (/TODO/.test(pdfText)) issues.push('в CV остался TODO');
const c = cv.contacts || {};
if (!c.email || !text.includes(norm(c.email))) issues.push('email не читается из PDF');
if (c.phone && !text.replace(/[\s ]/g, '').includes(String(c.phone).replace(/[\s ]/g, ''))) warns.push('телефон в PDF отличается от contacts.phone');
if (!/\b(19|20)\d{2}\b/.test(pdfText)) issues.push('в PDF не видно годов (даты опыта не читаются)');
if (/[•●▪✓★]/.test(pdfText) === false) { /* маркеры списков ок */ }
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(pdfText)) warns.push('в тексте есть эмодзи/иконки');

// название роли: слова из названия вакансии должны быть в cv.title
const h1 = (vacancy.match(/^#\s+(.+)$/m) || [])[1] || '';
const roleRaw = h1.includes(':') ? h1.split(':').slice(1).join(':') : h1;
const role = roleRaw.replace(/\(.*?\)/g, '').trim();
const stop = new Set(['the', 'and', 'for', 'of', 'in', 'at', 'with', 'engineer', 'developer', 'разработчик', 'инженер']);
const roleWords = norm(role).split(/[^\p{L}\p{N}.#+]+/u).filter(w => w.length > 1 && !stop.has(w));
const titleNorm = norm(cv.title || '');
const titleMiss = roleWords.filter(w => !titleNorm.includes(w));
if (roleWords.length && titleMiss.length > Math.floor(roleWords.length / 2)) {
  warns.push(`title CV «${cv.title}» мало похож на роль «${role}»: нет ${titleMiss.join(', ')}`);
}
if (onlySkills.length) warns.push(`только в списке навыков, без контекста в опыте: ${onlySkills.map(r => r.name).join(', ')}`);
if (!total) warns.push('в vacancy.md не найдено ни одного ключевого слова: добавь раздел «## ATS-ключевые слова»');

const passed = coverage >= THRESHOLD && issues.length === 0;
const report = {
  pdf: path.relative(root, pdfPath), threshold: THRESHOLD, coverage, context, passed,
  keywords: { total, found: total - missing.length, missing: missing.map(r => r.name), onlySkills: onlySkills.map(r => r.name) },
  excluded, issues, warns,
};

if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`ATS-проверка: ${report.pdf}`);
  console.log(`Покрытие ключевых слов: ${coverage}% (${total - missing.length}/${total}), порог ${THRESHOLD}%. Подтверждено в опыте: ${context}%`);
  if (missing.length) console.log(`Нет в CV: ${missing.map(r => r.name).join(', ')}`);
  if (excluded.length) console.log(`Исключено из расчёта: ${excluded.map(x => x.term + (x.why ? ` (${x.why})` : '')).join('; ')}`);
  for (const i of issues) console.log(`ОШИБКА: ${i}`);
  for (const w of warns) console.log(`Внимание: ${w}`);
  console.log(passed ? 'РЕЗУЛЬТАТ: PASS, CV готово' : 'РЕЗУЛЬТАТ: FAIL, поправь CV и запусти заново');
}
process.exit(passed ? 0 : 1);
