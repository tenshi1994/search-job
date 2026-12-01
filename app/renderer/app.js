// Интерфейс приложения: вакансии, карточка, чеклист, вопросы, блэклист, запуск Claude.
const STATUSES = ['new', 'needs_input', 'prepared', 'ready_for_review', 'applied', 'replied', 'interview', 'test_task', 'offer', 'rejected', 'ghosted', 'skipped', 'withdrawn'];
const ACTIVE = ['new', 'needs_input', 'prepared', 'ready_for_review', 'applied', 'replied', 'interview', 'test_task', 'offer'];
const RU = {
  new: 'новая', needs_input: 'нужен ответ', prepared: 'подготовлена', ready_for_review: 'к отправке', applied: 'отправлено',
  replied: 'ответили', interview: 'интервью', test_task: 'тестовое', offer: 'оффер', rejected: 'отказ', ghosted: 'тишина',
  skipped: 'пропущена', withdrawn: 'отозвана',
};

const S = {
  data: { vacancies: [], history: [], blacklist: [], questions: [], reminders: [] },
  tab: 'vacancies',
  f: { q: '', statuses: new Set(ACTIVE), source: '', sheet: '', min: 0 },
  sort: { k: 'stack_match', dir: -1 },
  selected: null,
  run: { running: false, info: null, last: null },
};

const $ = (sel, root = document) => root.querySelector(sel);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const vacById = id => S.data.vacancies.find(v => v.id === id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysSince = d => d ? Math.floor((Date.now() - Date.parse(d)) / 864e5) : null;
const stBadge = s => h('span', { class: 'st ' + s }, RU[s] || s);
const link = (text, fn) => h('a', { class: 'lnk', onclick: fn }, text);
const pendingQ = () => S.data.questions.filter(q => q.answer === null);
const answeredQ = () => S.data.questions.filter(q => q.answer !== null && !q.handled);

// ---------- загрузка ----------
async function reload() {
  S.data = await window.api.load();
  renderChrome();
  renderTab(S.tab, { soft: true });
  if (S.selected && !isEditing($('#drawer'))) openDrawer(S.selected, { keepOpen: true });
}
function isEditing(root) { return root && root.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); }

function renderChrome() {
  const d = S.data;
  const ready = d.vacancies.filter(v => ['ready_for_review', 'prepared'].includes(v.status)).length;
  $('#b-checklist').textContent = ready || '';
  $('#b-questions').textContent = pendingQ().length || '';
  $('#nav-stats').textContent = `вакансий: ${d.vacancies.length}\nотправлено: ${d.vacancies.filter(v => v.date_applied).length}`;
  $('#nav-stats').style.whiteSpace = 'pre';
  $('#b-run').className = 'dot' + (S.run.running ? ' on' : '');
  const due = (d.reminders || []).filter(r => !r.done && r.date <= today());
  const box = $('#reminders'); box.innerHTML = '';
  due.forEach(r => box.append(h('div', { class: 'banner' }, h('b', {}, 'Напоминание: '), r.text, h('span', { class: 'spacer' }),
    h('button', { class: 'btn', onclick: async () => { await window.api.doneReminder(r.id); reload(); } }, 'Готово'))));
}

function switchTab(tab) {
  S.tab = tab;
  document.querySelectorAll('#nav button[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('main > section').forEach(s => { s.hidden = s.id !== 'tab-' + tab; });
  renderTab(tab);
}
function renderTab(tab, opts = {}) {
  const root = $('#tab-' + tab);
  if (opts.soft && isEditing(root)) return; // не сбиваем ввод
  ({ vacancies: renderVacancies, checklist: renderChecklist, questions: renderQuestionsTab, blacklist: renderBlacklist, run: renderRun })[tab](root);
}

// ---------- вакансии ----------
function filtered() {
  const { q, statuses, source, sheet, min } = S.f;
  const ql = q.trim().toLowerCase();
  let list = S.data.vacancies.filter(v =>
    statuses.has(v.status) && (!source || v.source === source) && (!sheet || v.sheet === sheet) && (+v.stack_match || 0) >= min &&
    (!ql || (v.company + ' ' + v.role + ' ' + v.notes).toLowerCase().includes(ql)));
  const { k, dir } = S.sort;
  const num = ['stack_match'].includes(k);
  list.sort((a, b) => {
    const x = num ? (+a[k] || 0) : String(a[k] || ''), y = num ? (+b[k] || 0) : String(b[k] || '');
    return (x > y ? 1 : x < y ? -1 : 0) * dir || String(b.date_found).localeCompare(String(a.date_found));
  });
  return list;
}

function renderVacancies(root) {
  if (!root.dataset.built) {
    root.dataset.built = '1';
    root.append(
      h('div', { class: 'toolbar' },
        h('input', { type: 'text', id: 'f-q', placeholder: 'Поиск: компания, роль, заметки', size: 34, oninput: e => { S.f.q = e.target.value; updateTable(); } }),
        h('select', { id: 'f-source', onchange: e => { S.f.source = e.target.value; updateTable(); } }),
        h('select', { id: 'f-sheet', onchange: e => { S.f.sheet = e.target.value; updateTable(); } },
          h('option', { value: '' }, 'все листы'), h('option', { value: 'full-time' }, 'full-time'), h('option', { value: 'remote' }, 'remote')),
        h('label', { class: 'small muted' }, 'match от ', h('input', { type: 'number', id: 'f-min', value: 0, min: 0, max: 100, style: 'width:64px', oninput: e => { S.f.min = +e.target.value || 0; updateTable(); } })),
        h('span', { class: 'muted small', id: 'f-count' })),
      h('div', { class: 'chips', id: 'f-chips' }),
      h('table', {}, h('thead', {}, h('tr', {},
        ...[['stack_match', 'Match'], ['company', 'Компания'], ['role', 'Роль'], ['status', 'Статус'], ['source', 'Источник'], ['date_found', 'Найдена'], ['salary', 'Зарплата']]
          .map(([k, t]) => h('th', { onclick: () => { S.sort = { k, dir: S.sort.k === k ? -S.sort.dir : (k === 'stack_match' || k === 'date_found' ? -1 : 1) }; updateTable(); } }, t)))),
        h('tbody', { id: 'f-rows' })));
  }
  updateTable();
}

function updateTable() {
  const all = S.data.vacancies;
  const sources = [...new Set(all.map(v => v.source).filter(Boolean))].sort();
  const sel = $('#f-source');
  if (sel.options.length !== sources.length + 1) {
    sel.innerHTML = ''; sel.append(h('option', { value: '' }, 'все источники'), ...sources.map(s => h('option', { value: s }, s))); sel.value = S.f.source;
  }
  const counts = {}; all.forEach(v => { counts[v.status] = (counts[v.status] || 0) + 1; });
  const chips = $('#f-chips'); chips.innerHTML = '';
  chips.append(h('span', { class: 'chip', onclick: () => { S.f.statuses = new Set(ACTIVE); updateTable(); } }, 'активные'),
    h('span', { class: 'chip', onclick: () => { S.f.statuses = new Set(STATUSES); updateTable(); } }, 'все'));
  STATUSES.forEach(s => chips.append(h('span', {
    class: 'chip' + (S.f.statuses.has(s) ? ' on' : ''),
    onclick: () => { S.f.statuses.has(s) ? S.f.statuses.delete(s) : S.f.statuses.add(s); updateTable(); },
  }, RU[s], h('span', { class: 'n' }, counts[s] || 0))));
  const list = filtered();
  $('#f-count').textContent = `показано: ${list.length} из ${all.length}`;
  const body = $('#f-rows'); body.innerHTML = '';
  list.slice(0, 400).forEach(v => body.append(h('tr', { class: v.id === S.selected ? 'sel' : '', onclick: () => openDrawer(v.id) },
    h('td', { class: 'num' }, v.stack_match || ''), h('td', {}, v.company), h('td', {}, v.role), h('td', {}, stBadge(v.status)),
    h('td', {}, v.source), h('td', { class: 'small muted' }, v.date_found), h('td', { class: 'small' }, v.salary))));
}

// ---------- карточка вакансии ----------
async function openDrawer(id, { keepOpen } = {}) {
  const v = vacById(id); if (!v) return;
  S.selected = id;
  let dr = $('#drawer');
  if (!dr) { dr = h('div', { id: 'drawer' }); document.body.append(dr); }
  dr.innerHTML = '';
  const files = v.folder ? await window.api.folderFiles(v.folder) : [];
  const hist = await window.api.history(id);
  const docs = {};
  for (const name of ['apply.md', 'vacancy.md']) if (files.includes(name)) docs[name] = await window.api.readDoc(v.folder + '/' + name);
  const pdf = files.find(f => f.toLowerCase().endsWith('.pdf'));

  const statusSel = h('select', {}, ...STATUSES.map(s => h('option', { value: s, selected: s === v.status }, RU[s] + ' (' + s + ')')));
  const notes = h('textarea', {}, v.notes || '');
  const next = h('input', { type: 'text', value: v.next_step || '', size: 40 });
  const blReason = h('input', { type: 'text', size: 34, placeholder: 'Причина' });
  const docBox = h('div', { class: 'doc' });
  const docNames = Object.keys(docs);
  const showDoc = n => { docBox.textContent = docs[n] || ''; tabsBox.querySelectorAll('button').forEach(b => b.classList.toggle('primary', b.dataset.n === n)); };
  const tabsBox = h('div', { class: 'tabs' }, ...docNames.map(n => h('button', { class: 'btn', 'data-n': n, onclick: () => showDoc(n) }, n)));

  dr.append(
    h('button', { class: 'close', onclick: () => { S.selected = null; dr.remove(); updateTable(); } }, '×'),
    h('h2', {}, v.company + ': ' + v.role),
    h('div', { class: 'row' }, stBadge(v.status), h('span', { class: 'muted' }, 'match ' + (v.stack_match || '–')), h('span', { class: 'muted' }, v.source + ' · ' + v.sheet)),
    h('div', { class: 'kv' },
      h('div', {}, 'Ссылка'), h('div', {}, v.url ? link(v.url, () => window.api.openUrl(v.url)) : '–'),
      h('div', {}, 'Формат'), h('div', {}, v.format || '–'), h('div', {}, 'Зарплата'), h('div', {}, v.salary || '–'),
      h('div', {}, 'Найдена'), h('div', {}, v.date_found || '–'), h('div', {}, 'Опубликована'), h('div', {}, v.date_posted || '–'),
      h('div', {}, 'Отправлено'), h('div', {}, v.date_applied || '–'), h('div', {}, 'Папка'), h('div', {}, v.folder ? link(v.folder, () => window.api.openPath(v.folder)) : '–')),
    h('div', { class: 'row' },
      pdf ? h('button', { class: 'btn', onclick: () => window.api.openPath(v.folder + '/' + pdf) }, 'Открыть CV (PDF)') : null,
      v.folder ? h('button', { class: 'btn', onclick: () => window.api.openPath(v.folder) }, 'Открыть папку') : null,
      ['new', 'needs_input', 'prepared'].includes(v.status) ? h('button', { class: 'btn primary', onclick: async () => { switchTab('run'); await window.api.prepare(id); } }, 'Подготовить отклик (Claude)') : null),
    h('h3', {}, 'Статус'),
    h('div', { class: 'row' }, statusSel, h('button', { class: 'btn', onclick: async () => {
      const f = { status: statusSel.value }; if (f.status === 'applied' && !v.date_applied) f.date_applied = 'today';
      await window.api.updateVacancy(id, f); reload(); } }, 'Сохранить')),
    h('h3', {}, 'Заметки и следующий шаг'), notes, h('div', { class: 'row', style: 'margin-top:6px' }, next,
      h('button', { class: 'btn', onclick: async () => { await window.api.updateVacancy(id, { notes: notes.value, next_step: next.value }); reload(); } }, 'Сохранить')),
    docNames.length ? h('h3', {}, 'Документы') : null, docNames.length ? tabsBox : null, docNames.length ? docBox : null,
    h('h3', {}, 'История'), hist.length ? hist.map(x => h('div', { class: 'hist' }, `${x.date} · ${x.channel} ${x.direction}: ${x.summary}`)) : h('div', { class: 'muted small' }, 'пусто'),
    h('h3', {}, 'Блэклист'),
    h('div', { class: 'row' }, blReason, h('button', { class: 'btn danger', onclick: async () => {
      await window.api.addBlacklist(v.company, blReason.value.trim() || 'добавлено из приложения'); reload(); } }, 'Добавить компанию в блэклист')));
  if (docNames.length) showDoc(docNames[0]);
  if (!keepOpen) updateTable();
}

// ---------- чеклист ----------
const CL = { view: 'runs', statuses: new Set(['ready_for_review', 'prepared', 'needs_input']), open: new Set(), inited: false };
const CL_FILTERS = [
  ['к отправке', ['ready_for_review', 'prepared']], ['нужен ответ', ['needs_input']], ['отправлено', ['applied']],
  ['ответы/интервью', ['replied', 'interview', 'test_task', 'offer']], ['отказ/тишина', ['rejected', 'ghosted']],
  ['новые', ['new']], ['пропущено', ['skipped', 'withdrawn']],
];

// дата и ран вакансии: из папки applications/<дата>/run-<N>/..., иначе по дате находки
function runKey(v) {
  const m = /applications\/(\d{4}-\d{2}-\d{2})\/(?:run-(\d+)\/)?/.exec((v.folder || '').replace(/\\/g, '/'));
  if (m) return { date: m[1], run: m[2] ? +m[2] : 0 };
  return { date: v.date_found || '—', run: -1 };
}
const runTitle = r => r > 0 ? `Ран ${r}` : r === 0 ? 'Подготовлено (до разбивки на раны)' : 'Записано без подготовки';

// Пропуск: сначала поле «почему», затем запись в файл чеклиста и трекер
function skipForm(card, v) {
  if (card.querySelector('.skipform')) return;
  const inp = h('input', { type: 'text', placeholder: 'Почему пропускаю?', style: 'flex:1;min-width:260px' });
  const go = async () => { const r = await window.api.skip(v.id, inp.value.trim() || 'без причины'); reload(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  card.append(h('div', { class: 'row skipform', style: 'margin-top:8px' }, inp,
    h('button', { class: 'btn primary', onclick: go }, 'Подтвердить'),
    h('button', { class: 'btn', onclick: e => e.target.closest('.skipform').remove() }, 'Отмена')));
  inp.focus();
}

function clCard(v, compact) {
  const actions = ['ready_for_review', 'prepared'].includes(v.status);
  const head = h('div', { class: 'row' }, h('span', { class: 'title' }, v.company + ': ' + v.role), h('span', { class: 'muted' }, 'match ' + (v.stack_match || '–')), stBadge(v.status),
    v.date_applied ? h('span', { class: 'muted small' }, 'отправлено ' + v.date_applied) : null);
  if (compact && !actions) return h('div', { class: 'card', style: 'cursor:pointer;padding:6px 12px', onclick: () => openDrawer(v.id) }, head);
  return h('div', { class: 'card' }, head,
    v.notes ? h('div', { class: 'small muted', style: 'margin:4px 0 8px' }, v.notes) : null,
    h('div', { class: 'row', style: 'margin-top:6px' },
      v.url ? h('button', { class: 'btn', onclick: () => window.api.openUrl(v.url) }, 'Вакансия') : null,
      v.folder ? h('button', { class: 'btn', onclick: () => window.api.openPath(v.folder + '/apply.md') }, 'apply.md') : null,
      v.folder ? h('button', { class: 'btn', onclick: () => window.api.openPath(v.folder) }, 'Папка с CV') : null,
      h('button', { class: 'btn', onclick: () => openDrawer(v.id) }, 'Карточка'),
      h('span', { style: 'flex:1' }),
      actions ? h('button', { class: 'btn ok', onclick: async () => { await window.api.sent(v.id); reload(); } }, 'Отправил') : null,
      actions ? h('button', { class: 'btn', onclick: ev => skipForm(ev.target.closest('.card'), v) }, 'Пропускаю') : null));
}

// Кнопка синхронизации с Google Sheets (запускает /sync-sheets через Claude)
function syncButton() {
  const pend = (S.data.syncState && S.data.syncState.pending) || 0;
  const busy = S.run.running && S.run.info && S.run.info.kind === 'sync';
  const last = S.data.syncState && S.data.syncState.last;
  return h('div', { class: 'row' },
    last ? h('span', { class: 'muted small' }, 'синхронизировано: ' + new Date(last).toLocaleString()) : null,
    h('button', { class: 'btn' + (pend ? ' primary' : ''), disabled: S.run.running, title: 'Запускает /sync-sheets: CSV → Google Sheets',
      onclick: async () => { const r = await window.api.sync(); if (!r.ok) alert(r.error); else reload(); } },
      busy ? 'Синхронизация идёт…' : 'Синхронизировать с Sheets' + (pend ? ` (${pend})` : '')));
}

function renderChecklist(root) {
  root.innerHTML = '';
  const vs = S.data.vacancies;
  const ready = vs.filter(v => ['ready_for_review', 'prepared'].includes(v.status)).length;
  root.append(
    h('div', { class: 'row', style: 'margin-bottom:10px' }, h('h2', { style: 'margin:0' }, 'Чеклист'),
      h('button', { class: 'btn' + (CL.view === 'runs' ? ' primary' : ''), onclick: () => { CL.view = 'runs'; renderChecklist(root); } }, 'По датам и ранам'),
      h('button', { class: 'btn' + (CL.view === 'waiting' ? ' primary' : ''), onclick: () => { CL.view = 'waiting'; renderChecklist(root); } }, 'Ждём ответа'),
      h('span', { class: 'muted small' }, `к отправке сейчас: ${ready}`),
      h('span', { style: 'flex:1' }),
      syncButton()));
  if (CL.view === 'waiting') return renderWaiting(root);

  // фильтр статусов
  root.append(h('div', { class: 'chips' }, ...CL_FILTERS.map(([title, sts]) => {
    const on = sts.every(s => CL.statuses.has(s));
    const n = vs.filter(v => sts.includes(v.status)).length;
    return h('span', { class: 'chip' + (on ? ' on' : ''), onclick: () => { sts.forEach(s => on ? CL.statuses.delete(s) : CL.statuses.add(s)); renderChecklist(root); } }, title, h('span', { class: 'n' }, n));
  })));

  // группы: дата -> ран
  const groups = {};
  vs.filter(v => CL.statuses.has(v.status)).forEach(v => {
    const { date, run } = runKey(v);
    ((groups[date] ||= {})[run] ||= []).push(v);
  });
  const dates = Object.keys(groups).sort().reverse();
  if (!dates.length) return root.append(h('div', { class: 'muted' }, 'Ничего не найдено по выбранным статусам.'));
  if (!CL.inited) { CL.inited = true; if (dates[0]) CL.open.add(dates[0]); }

  dates.forEach(date => {
    const runs = Object.keys(groups[date]).map(Number).sort((a, b) => b - a);
    const total = runs.reduce((n, r) => n + groups[date][r].length, 0);
    const toSend = runs.reduce((n, r) => n + groups[date][r].filter(v => ['ready_for_review', 'prepared'].includes(v.status)).length, 0);
    const opened = CL.open.has(date);
    root.append(h('div', { class: 'card', style: 'background:#eef2fb;cursor:pointer;margin-top:12px', onclick: () => { opened ? CL.open.delete(date) : CL.open.add(date); renderChecklist(root); } },
      h('div', { class: 'row' }, h('span', { class: 'title' }, (opened ? '▾ ' : '▸ ') + date), h('span', { class: 'muted' }, `${total} вак.`),
        toSend ? h('span', { class: 'st ready_for_review' }, `к отправке: ${toSend}`) : null)));
    if (!opened) return;
    runs.forEach(r => {
      root.append(h('h3', { style: 'margin:10px 0 6px 6px' }, `${runTitle(r)} · ${groups[date][r].length}`));
      groups[date][r].sort((a, b) => (+b.stack_match || 0) - (+a.stack_match || 0)).forEach(v => root.append(h('div', { style: 'margin-left:6px' }, clCard(v, true))));
    });
  });
}

function renderWaiting(root) {
  const waiting = S.data.vacancies.filter(v => v.status === 'applied').sort((a, b) => String(a.date_applied).localeCompare(String(b.date_applied)));
  root.append(h('h3', {}, `Ждём ответа (${waiting.length}), старые сверху`));
  waiting.forEach(v => {
    const d = daysSince(v.date_applied);
    root.append(h('div', { class: 'card', onclick: () => openDrawer(v.id), style: 'cursor:pointer;padding:6px 12px' },
      h('span', { class: 'title' }, v.company), ' · ', v.role, h('span', { class: 'muted small' }, `  ${v.date_applied || ''}${d != null ? ` (${d} дн.)` : ''}`),
      d != null && d >= 7 ? h('span', { class: 'st rejected', style: 'margin-left:8px' }, d >= 21 ? 'ghosted?' : 'follow-up') : null));
  });
}

// ---------- вопросы ----------
function questionCard(q, afterAnswer) {
  const v = vacById(q.vacancy_id);
  const confirm = q.kind === 'confirm_send';
  const input = h('input', { type: 'text', size: 44, placeholder: 'Свой ответ' });
  const submit = async val => { if (val === '') return; await window.api.answer(q.qid, val); afterAnswer(); };
  return h('div', { class: 'card q' },
    h('div', { class: 'row' }, confirm ? h('span', { class: 'st ready_for_review' }, 'подтверждение отправки') : h('span', { class: 'st needs_input' }, 'вопрос'),
      v ? link(v.company + ': ' + v.role, () => openDrawer(v.id)) : h('span', {}, q.vacancy_id)),
    q.field ? h('div', { class: 'small muted' }, 'Поле: ' + q.field) : null,
    h('div', { style: 'margin:6px 0;white-space:pre-wrap' }, q.question),
    q.options.length ? h('div', { class: 'opts' }, ...q.options.map(o => h('button', { class: 'btn' + (o.toLowerCase() === 'да' ? ' ok' : ''), onclick: () => submit(o) }, o))) : null,
    h('div', { class: 'row' }, input, h('button', { class: 'btn primary', onclick: () => submit(input.value.trim()) }, 'Ответить'),
      h('button', { class: 'btn', onclick: async () => { await window.api.skipQuestion(q.qid); afterAnswer(); } }, 'Пропустить')));
}

function renderQuestions(root, afterAnswer) {
  root.innerHTML = '';
  const pend = pendingQ(), done = answeredQ();
  root.append(h('h2', {}, `Вопросы к вам (${pend.length})`));
  if (!pend.length) root.append(h('div', { class: 'muted' }, 'Нет новых вопросов.'));
  pend.forEach(q => root.append(questionCard(q, afterAnswer)));
  if (done.length) {
    root.append(h('h3', {}, `Отвечено, ждёт применения (${done.length})`));
    done.forEach(q => { const v = vacById(q.vacancy_id); root.append(h('div', { class: 'card' }, h('div', { class: 'small muted' }, v ? v.company + ': ' + v.role : q.vacancy_id), h('div', {}, q.question), h('div', {}, h('b', {}, '→ ' + q.answer)))); });
  }
  root.append(h('div', { class: 'row', style: 'margin-top:12px' },
    h('button', { class: 'btn primary', disabled: !done.length || S.run.running, onclick: async () => {
      const r = await window.api.resume(); if (!r.ok) return alert(r.error); closeModal(); switchTab('run'); } },
      'Применить ответы (запустить Claude)'),
    S.run.running ? h('span', { class: 'muted small' }, 'Сейчас идёт ран, подождите завершения') : null));
}

function renderQuestionsTab(root) {
  renderQuestions(root, () => reload());
  const rem = h('div', {}, h('h3', {}, 'Напоминания'));
  const date = h('input', { type: 'date', value: today() }), text = h('input', { type: 'text', size: 40, placeholder: 'Что напомнить' });
  rem.append(h('div', { class: 'row' }, date, text, h('button', { class: 'btn', onclick: async () => { if (!text.value.trim()) return; await window.api.addReminder(date.value, text.value.trim()); reload(); } }, 'Добавить')));
  (S.data.reminders || []).filter(r => !r.done).forEach(r => rem.append(h('div', { class: 'hist row' }, h('span', { class: 'muted' }, r.date), r.text, h('span', { style: 'flex:1' }),
    h('button', { class: 'btn', onclick: async () => { await window.api.removeReminder(r.id); reload(); } }, 'Удалить'))));
  root.append(rem);
}

function showQuestionsModal() {
  const body = $('#modal-body'); const modal = $('#modal');
  const paint = async () => {
    S.data = await window.api.load(); renderChrome();
    renderQuestions(body, paint);
    body.prepend(h('div', { class: 'row', style: 'margin-bottom:8px' }, h('b', {}, 'Ран завершён: нужны ваши ответы'), h('span', { style: 'flex:1' }), h('button', { class: 'btn', onclick: closeModal }, 'Позже')));
    if (!pendingQ().length && !answeredQ().length) closeModal();
  };
  modal.hidden = false; paint();
}
function closeModal() { $('#modal').hidden = true; }

// ---------- блэклист ----------
function renderBlacklist(root) {
  root.innerHTML = '';
  const company = h('input', { type: 'text', placeholder: 'Компания', size: 28 }), reason = h('input', { type: 'text', placeholder: 'Причина', size: 44 });
  root.append(h('h2', {}, `Блэклист (${S.data.blacklist.length})`),
    h('div', { class: 'row', style: 'margin-bottom:10px' }, company, reason, h('button', { class: 'btn primary', onclick: async () => {
      if (!company.value.trim()) return; await window.api.addBlacklist(company.value.trim(), reason.value.trim()); reload(); } }, 'Добавить')),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Компания'), h('th', {}, 'Причина'), h('th', {}, 'Дата'), h('th', {}, ''))),
      h('tbody', {}, ...S.data.blacklist.map(b => h('tr', { style: 'cursor:default' }, h('td', {}, b.company), h('td', {}, b.reason), h('td', { class: 'small muted' }, b.date_added),
        h('td', {}, h('button', { class: 'btn danger', onclick: async () => { if (confirm('Убрать из блэклиста: ' + b.company + '?')) { await window.api.removeBlacklist(b.company); reload(); } } }, 'Убрать')))))));
}

// ---------- запуск Claude ----------
function logLine(ev) {
  const log = $('#log'); if (!log) return;
  const cls = 't-' + ev.t;
  log.append(h('div', { class: cls }, ev.t === 'tool' ? '▸ ' + ev.text : ev.text));
  log.scrollTop = log.scrollHeight;
}

async function renderRun(root) {
  const st = await window.api.runState();
  S.run = { running: st.running, info: st.info, last: st.last };
  renderChrome();
  root.innerHTML = '';
  const prepSel = h('select', { id: 'prep-sel', style: 'max-width:340px' },
    ...S.data.vacancies.filter(v => ['new', 'needs_input'].includes(v.status)).sort((a, b) => (+b.stack_match || 0) - (+a.stack_match || 0))
      .map(v => h('option', { value: v.id }, `${v.stack_match || '–'} · ${v.company}: ${v.role}`.slice(0, 80))));
  const custom = h('textarea', { placeholder: 'Свободный запрос к Claude (например: «Проверь, заработал ли сайт Softia, и если да, подготовь отклик»)' });
  const dis = st.running;
  root.append(
    h('h2', {}, 'Запуск Claude'),
    h('div', { class: 'row', style: 'margin-bottom:10px' },
      h('button', { class: 'btn primary', disabled: dis, onclick: async () => { const r = await window.api.hunt(); if (!r.ok) alert(r.error); } }, 'Hunt: обход площадок'),
      h('button', { class: 'btn', disabled: dis, onclick: async () => { const r = await window.api.sync(); if (!r.ok) alert(r.error); } }, 'Синхронизировать Google Sheets'),
      h('button', { class: 'btn', disabled: dis || !answeredQ().length, onclick: async () => { const r = await window.api.resume(); if (!r.ok) alert(r.error); } }, `Применить ответы (${answeredQ().length})`),
      h('button', { class: 'btn danger', disabled: !dis, onclick: () => window.api.stop() }, 'Остановить')),
    h('div', { class: 'row', style: 'margin-bottom:10px' }, prepSel,
      h('button', { class: 'btn', disabled: dis || !prepSel.options.length, onclick: async () => { const r = await window.api.prepare(prepSel.value); if (!r.ok) alert(r.error); } }, 'Подготовить отклик')),
    h('div', { style: 'margin-bottom:10px' }, custom, h('div', { style: 'margin-top:6px' },
      h('button', { class: 'btn', disabled: dis, onclick: async () => { if (!custom.value.trim()) return; const r = await window.api.custom(custom.value.trim()); if (!r.ok) alert(r.error); } }, 'Выполнить запрос'))),
    h('div', { id: 'run-status', class: 'muted', style: 'margin-bottom:6px' }),
    h('div', { id: 'log' }));
  updateRunStatus();
  (st.log || []).forEach(logLine);
}

function updateRunStatus() {
  const el = $('#run-status'); if (!el) return;
  const { running, info, last } = S.run;
  if (running && info) el.textContent = `Идёт: ${info.label} (с ${new Date(info.started).toLocaleTimeString()})`;
  else if (last) el.textContent = `Последний ран: ${last.label}: ${last.error ? 'ошибка ' + (last.errorText || '') : 'завершён'}` + (last.cost != null ? ` · $${(+last.cost).toFixed(2)} · ходов: ${last.turns}` : '');
  else el.textContent = 'Ран не запускался.';
}

// ---------- события ----------
window.api.onChanged(() => reload());
window.api.onLog(ev => { logLine(ev); });
window.api.onStarted(info => { S.run = { running: true, info, last: S.run.last }; renderChrome(); if (S.tab === 'run') renderRun($('#tab-run')); if (S.tab === 'checklist') renderChecklist($('#tab-checklist')); });
window.api.onDone(async ({ info, pending }) => {
  S.run = { running: false, info: null, last: info };
  await reload();
  if (S.tab === 'run') renderRun($('#tab-run'));
  if (pending > 0) showQuestionsModal();
});
document.querySelectorAll('#nav button[data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

(async () => {
  const st = await window.api.runState();
  S.run = { running: st.running, info: st.info, last: st.last };
  await reload();
  if (pendingQ().length) renderChrome();
})();
