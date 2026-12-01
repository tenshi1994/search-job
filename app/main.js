const { app, BrowserWindow, ipcMain, shell, Notification } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const data = require('./lib/data');
const store = require('./lib/store');
const checklist = require('./lib/checklist');
const { Runner } = require('./lib/runner');

const ICON = path.join(__dirname, 'icon.png');
const runner = new Runner();
let win;
let logBuf = [];          // последние события лога (чтобы окно могло восстановить их после перезагрузки)
let lastRun = null;

const send = (ch, payload) => { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); };
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function notify(title, body) {
  try { if (Notification.isSupported()) new Notification({ title, body, icon: ICON }).show(); } catch { /* без уведомлений */ }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1480, height: 920, title: 'Поиск работы', icon: ICON,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// Любое изменение CSV/очереди (мной, Claude или руками) обновляет окно
function watchFiles() {
  let t = null;
  const bump = () => { clearTimeout(t); t = setTimeout(() => send('data:changed'), 300); };
  for (const dir of [data.TRACKER, store.DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.watch(dir, { persistent: false }, (_e, name) => { if (name && /\.(csv|json)$/.test(name)) bump(); });
  }
}

// ---------- ран Claude ----------
runner.on('log', ev => { logBuf.push(ev); if (logBuf.length > 1500) logBuf.shift(); send('run:log', ev); });
runner.on('done', info => {
  lastRun = info;
  if (info.kind === 'sync' && !info.error) store.sync.reset();
  const pending = store.questions.all().filter(q => q.answer === null);
  send('run:done', { info, pending: pending.length });
  notify(info.error ? 'Ран завершился с ошибкой' : 'Ран завершён',
    pending.length ? `${info.label}. Вопросов к вам: ${pending.length}` : info.label);
});

function startRun(kind, label, prompt) {
  if (runner.running) return { ok: false, error: 'Ран уже идёт' };
  logBuf = [];
  try { runner.start({ kind, label, prompt }); } catch (e) { return { ok: false, error: e.message }; }
  send('run:started', runner.info);
  return { ok: true };
}

const PROMPTS = {
  hunt: () => '/hunt',
  sync: marks => {
    if (!marks.length) return '/sync-sheets';
    const files = [...new Set(marks.map(m => m.file).filter(Boolean))];
    const rows = marks.map(m => `- ${m.company}: ${m.role} (id ${m.id}) → ${m.action === 'sent' ? 'ОТПРАВИЛ ' + m.date : 'ПРОПУСКАЮ, причина: ' + m.reason}`);
    return [
      'Пользователь заполнил чеклист' + (files.length > 1 ? 'ы' : '') + ': ' + (files.join(', ') || 'checklists/') + '. Он отметил в приложении (чекбоксы в файле уже проставлены, трекер обновлён через tracker.mjs):',
      ...rows, '',
      'Сделай: 1) прочитай эти файлы чеклиста и сверь отметки с трекером (Отправил → applied + date_applied, Пропускаю → skipped с причиной в notes); если что-то расходится, исправь через node tracker/tracker.mjs; 2) выполни /sync-sheets; 3) коротко отчитайся, что синхронизировано.',
    ].join('\n');
  },
  prepare: id => `/prepare-application ${id}`,
  inbox: () => '/inbox',
};

function resumePrompt(items) {
  const rows = items.map(q => ({
    вакансия: q.vacancy_id, тип: q.kind, вопрос: q.question, поле: q.field || undefined, ответ: q.answer,
  }));
  return [
    'Пользователь ответил на накопленные вопросы из прошлого рана. Доведи эти вакансии до конца, остальное не трогай.',
    'Для каждого ответа: найди вакансию в трекере и папку applications/, учти ответ (вписать в apply.md, заполнить поле формы, поправить CV/письмо) и обнови статус.',
    'Ответ «Да» на вопрос типа confirm_send это явное подтверждение пользователя ровно на то действие, что описано в вопросе: выполни его (форма должна быть уже заполнена; если вкладки нет, открой и заполни заново по apply.md), затем: applied, --date_applied today, log --direction out.',
    'Ответ «Нет» на confirm_send: не отправляй, поставь skipped с причиной в notes. Если ответ пустой или «пропустить», оставь needs_input.',
    'Если появятся новые вопросы, не блокируйся: ставь их в очередь через node app/bin/ask.mjs.',
    '',
    'Ответы (JSON):',
    JSON.stringify(rows, null, 2),
  ].join('\n');
}

// ---------- IPC ----------
const handle = (ch, fn) => ipcMain.handle(ch, (_e, ...a) => fn(...a));

handle('data:load', () => ({ ...data.loadAll(), reminders: store.reminders.all(), syncState: store.sync.get(), root: data.ROOT }));
handle('vacancy:update', async (id, fields) => { const r = await data.updateVacancy(id, fields); if (r.code === 0) store.sync.bump(); return r; });
handle('vacancy:history', id => data.loadAll().history.filter(h => h.id === id));
handle('blacklist:add', (company, reason) => data.addBlacklist(company, reason));
handle('blacklist:remove', company => data.runTracker(['unblacklist', '--company', company]));
const findVac = id => data.loadAll().vacancies.find(v => v.id === id);
handle('checklist:sent', async id => {
  const v = findVac(id), date = todayStr();
  const r = await data.updateVacancy(id, { status: 'applied', date_applied: 'today' });
  await data.logHistory(id, 'app', 'out', 'Отклик отправлен пользователем (отметка в приложении)');
  const file = v ? checklist.mark(v, 'sent', { date }) : null;
  store.sync.bump({ id, company: v && v.company, role: v && v.role, action: 'sent', date, file });
  return { ...r, file };
});
handle('checklist:skip', async (id, reason) => {
  const v = findVac(id), date = todayStr();
  reason = String(reason || '').trim() || 'без причины';
  const fields = { status: 'skipped' };
  if (v) fields.notes = ((v.notes ? v.notes + ' | ' : '') + 'Пропущено: ' + reason).slice(0, 1000);
  const r = await data.updateVacancy(id, fields);
  const file = v ? checklist.mark(v, 'skip', { reason }) : null;
  store.sync.bump({ id, company: v && v.company, role: v && v.role, action: 'skip', reason, date, file });
  return { ...r, file };
});

handle('doc:read', rel => {
  const full = path.resolve(data.ROOT, rel);
  if (!full.startsWith(data.ROOT) || !fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
});
handle('folder:files', rel => {
  const full = path.resolve(data.ROOT, rel || '');
  if (!rel || !full.startsWith(data.ROOT) || !fs.existsSync(full)) return [];
  return fs.readdirSync(full);
});
handle('open:path', rel => { const full = path.resolve(data.ROOT, rel); if (full.startsWith(data.ROOT)) return shell.openPath(full); });
handle('open:url', url => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });

handle('questions:answer', (qid, answer) => { store.questions.answer(qid, answer); return store.questions.all(); });
handle('questions:skip', qid => { store.questions.skip(qid); return store.questions.all(); });
handle('reminders:add', (date, text) => { store.reminders.add(date, text); });
handle('reminders:done', id => { store.reminders.done(id); });
handle('reminders:remove', id => { store.reminders.remove(id); });

handle('run:state', () => ({ running: runner.running, info: runner.info, last: lastRun, log: logBuf }));
handle('run:hunt', () => startRun('hunt', 'Hunt (обход площадок)', PROMPTS.hunt()));
handle('run:sync', () => startRun('sync', 'Синхронизация с Google Sheets', PROMPTS.sync(store.sync.get().marks || [])));
handle('run:inbox', () => startRun('inbox', 'Inbox (входящие)', PROMPTS.inbox()));
handle('run:prepare', id => startRun('prepare', `Подготовка отклика ${id}`, PROMPTS.prepare(id)));
handle('run:custom', text => startRun('custom', 'Свободный запрос', String(text).slice(0, 4000)));
handle('run:resume', () => {
  if (runner.running) return { ok: false, error: 'Ран уже идёт' };
  const items = store.questions.takeAnswered().filter(q => q.answer !== '');
  if (!items.length) return { ok: false, error: 'Нет отвеченных вопросов' };
  const res = startRun('resume', `Добивающий ран (ответов: ${items.length})`, resumePrompt(items));
  if (!res.ok) store.questions.untake(items.map(q => q.qid));
  return res;
});
handle('run:stop', () => { runner.stop(); return true; });

// ---------- напоминания ----------
function checkReminders() {
  const due = store.reminders.due(todayStr());
  if (due.length) { notify('Напоминание', due.map(r => r.text).join('\n')); send('data:changed'); }
}

app.setAppUserModelId('job-search-app');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  createWindow(); watchFiles();
  if (process.env.APP_SCREENSHOT) {   // отладка: снимок окна и выход
    win.webContents.on('did-finish-load', () => setTimeout(async () => {
      if (process.env.APP_CLICK) await win.webContents.executeJavaScript(process.env.APP_CLICK);
      setTimeout(async () => { fs.writeFileSync(process.env.APP_SCREENSHOT, (await win.webContents.capturePage()).toPNG()); app.quit(); }, +process.env.APP_WAIT || 1500);
    }, 2500));
  }
  setTimeout(checkReminders, 4000);
  setInterval(checkReminders, 30 * 60 * 1000);
});
app.on('window-all-closed', () => { runner.stop(); app.quit(); });
