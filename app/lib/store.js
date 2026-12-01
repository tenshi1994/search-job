// Очередь вопросов и напоминания: файлы в app/queue/.
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.resolve(__dirname, '..', 'queue');
const QFILE = path.join(DIR, 'questions.json');
const RFILE = path.join(DIR, 'reminders.json');

function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } }
function writeJson(file, v) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(v, null, 2)); }

const questions = {
  all: () => readJson(QFILE, []),
  answer(qid, answer) {
    const list = questions.all();
    const q = list.find(x => x.qid === qid);
    if (q) { q.answer = String(answer); q.answered = new Date().toISOString(); writeJson(QFILE, list); }
    return list;
  },
  skip(qid) {
    // «не отвечу»: вопрос закрывается без ответа, вакансия остаётся needs_input
    const list = questions.all();
    const q = list.find(x => x.qid === qid);
    if (q) { q.answer = ''; q.answered = new Date().toISOString(); q.handled = true; q.skipped = true; writeJson(QFILE, list); }
    return list;
  },
  // Ответы, которые ещё не отданы Claude, помечаются handled в момент запуска добивающего рана
  takeAnswered() {
    const list = questions.all();
    const take = list.filter(q => q.answer !== null && !q.handled);
    take.forEach(q => { q.handled = true; });
    writeJson(QFILE, list);
    return take;
  },
  untake(qids) {
    const list = questions.all();
    list.forEach(q => { if (qids.includes(q.qid)) q.handled = false; });
    writeJson(QFILE, list);
  },
};

const reminders = {
  all: () => readJson(RFILE, []),
  add(date, text) {
    const list = reminders.all();
    list.push({ id: 'r' + Date.now().toString(36), date, text, done: false });
    writeJson(RFILE, list);
  },
  done(id) {
    const list = reminders.all();
    const r = list.find(x => x.id === id);
    if (r) { r.done = true; writeJson(RFILE, list); }
  },
  remove(id) { writeJson(RFILE, reminders.all().filter(x => x.id !== id)); },
  due(today) { return reminders.all().filter(r => !r.done && r.date <= today); },
};

// Сколько изменений сделано в приложении после последней синхронизации с Google Sheets
const SFILE = path.join(DIR, 'sync-state.json');
const sync = {
  get: () => readJson(SFILE, { pending: 0, last: null, marks: [] }),
  bump(mark) {
    const s = sync.get(); s.pending = (s.pending || 0) + 1;
    if (mark) (s.marks ||= []).push(mark);
    writeJson(SFILE, s);
  },
  reset() { writeJson(SFILE, { pending: 0, last: new Date().toISOString(), marks: [] }); },
};

module.exports = { DIR, QFILE, RFILE, questions, reminders, sync };
