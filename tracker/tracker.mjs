#!/usr/bin/env node
// Трекер откликов на CSV. Без зависимостей. Node 18+.
//
//   node tracker/tracker.mjs check  --company "Acme" [--url URL] [--role "..."] [--posted YYYY-MM-DD]
//   node tracker/tracker.mjs add    --sheet full-time|remote --company ... --role ... [--url ...] [--field value ...]
//   node tracker/tracker.mjs update --id ID --status applied [--date_applied today] [--field value ...]
//   node tracker/tracker.mjs log    --id ID --channel email --direction in|out|draft --summary "..."
//   node tracker/tracker.mjs list   [--sheet ...] [--status new] [--company ...] [--min-match 70]
//   node tracker/tracker.mjs stats
//   node tracker/tracker.mjs blacklist --company "..." --reason "..."
//   node tracker/tracker.mjs unblacklist --company "..."
//
// Коды выхода: 0 — ок, 1 — ошибка, 2 — дубль, 3 — компания в блэклисте, 4 — вакансия старше MAX_AGE_DAYS.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

const VACANCY_COLS = ['id', 'date_found', 'date_posted', 'date_applied', 'company', 'role', 'source', 'url',
  'format', 'salary', 'stack_match', 'status', 'folder', 'next_step', 'notes'];
const SHEETS = {
  'full-time': { file: 'full-time.csv', cols: VACANCY_COLS },
  'remote': { file: 'remote.csv', cols: VACANCY_COLS },
  'history': { file: 'history.csv', cols: ['date', 'id', 'company', 'channel', 'direction', 'summary'] },
  'blacklist': { file: 'blacklist.csv', cols: ['company', 'reason', 'date_added'] },
};
const VACANCY_SHEETS = ['full-time', 'remote'];
const MAX_AGE_DAYS = 7; // вакансии старше пропускаем (по дате публикации --posted)
const STATUSES = ['new', 'skipped', 'needs_input', 'prepared', 'ready_for_review', 'applied',
  'replied', 'interview', 'test_task', 'offer', 'rejected', 'ghosted', 'withdrawn'];

// ---------- CSV ----------
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
      } else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.length > 1 || row[0] !== '') rows.push(row); }
  return rows;
}
const esc = v => {
  v = v == null ? '' : String(v);
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

function load(sheet) {
  const { file, cols } = SHEETS[sheet];
  const p = path.join(DIR, file);
  if (!fs.existsSync(p)) return [];
  const rows = parseCSV(fs.readFileSync(p, 'utf8'));
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).map(r => Object.fromEntries(cols.map(c => [c, r[header.indexOf(c)] ?? ''])));
}
function save(sheet, records) {
  const { file, cols } = SHEETS[sheet];
  const out = [cols.join(','), ...records.map(r => cols.map(c => esc(r[c])).join(','))].join('\n') + '\n';
  const p = path.join(DIR, file);
  fs.writeFileSync(p + '.tmp', '﻿' + out, 'utf8');
  fs.renameSync(p + '.tmp', p);
}

// ---------- helpers ----------
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const val = v => (v === 'today' ? today() : v);

const normCompany = s => (s || '').toLowerCase()
  .replace(/["'«»().,]/g, ' ')
  .replace(/\b(inc|llc|ltd|limited|gmbh|corp|corporation|co|plc|sa|bv|ag|ооо|ао|зао|ип)\b/g, ' ')
  .replace(/\s+/g, ' ').trim();
const normRole = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function normUrl(u) {
  if (!u) return '';
  try {
    const x = new URL(u.trim());
    x.hash = '';
    for (const k of [...x.searchParams.keys()]) {
      if (/^(utm_|ref|refid|trackingid|tracking|from|source|src|fbclid|gclid)/i.test(k)) x.searchParams.delete(k);
    }
    x.hostname = x.hostname.toLowerCase().replace(/^www\./, '');
    return (x.hostname + x.pathname.replace(/\/+$/, '') + (x.search || '')).toLowerCase();
  } catch { return u.trim().toLowerCase(); }
}
const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slug = (s, n = 24) => (s || '').toLowerCase().split('').map(c => TRANSLIT[c] ?? c).join('')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n).replace(/-+$/, '');

function parseArgs(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) {
      const k = t.slice(2).replace(/-/g, '_');
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) a[k] = 'true';
      else { a[k] = next; i++; }
    } else a._.push(t);
  }
  return a;
}
function staleCheck(a) {
  if (!a.posted) return;
  const t = Date.parse(val(a.posted));
  if (Number.isNaN(t)) die('--posted: формат YYYY-MM-DD');
  const age = Math.floor((Date.now() - t) / 864e5);
  if (age > MAX_AGE_DAYS) { console.log(`STALE: опубликована ${a.posted} (${age} дн. назад, лимит ${MAX_AGE_DAYS}) — пропустить без записи`); process.exit(4); }
}
const die = (msg, code = 1) => { console.error(msg); process.exit(code); };
const allVacancies = () => VACANCY_SHEETS.flatMap(s => load(s).map(r => ({ ...r, _sheet: s })));

function findBlacklisted(company) {
  const n = normCompany(company);
  if (!n) return null;
  return load('blacklist').find(b => {
    const bn = normCompany(b.company);
    return bn && (bn === n || (Math.min(bn.length, n.length) >= 4 && (n.includes(bn) || bn.includes(n))));
  }) || null;
}
function findDuplicate({ company, url, role }) {
  const nu = normUrl(url), nc = normCompany(company), nr = normRole(role);
  return allVacancies().find(r =>
    (nu && normUrl(r.url) === nu) ||
    (nc && nr && normCompany(r.company) === nc && normRole(r.role) === nr)) || null;
}

// ---------- commands ----------
const cmds = {
  check(a) {
    if (!a.company && !a.url) die('Нужно --company и/или --url');
    const bl = findBlacklisted(a.company);
    if (bl) { console.log(`BLACKLISTED: ${bl.company} — ${bl.reason}`); process.exit(3); }
    const d = findDuplicate(a);
    if (d) { console.log(`DUPLICATE: ${d.id} [${d._sheet}] ${d.company} — ${d.role} (status: ${d.status})`); process.exit(2); }
    staleCheck(a);
    console.log('OK: новая вакансия, в блэклисте нет');
  },

  add(a) {
    const sheet = a.sheet || 'full-time';
    if (!VACANCY_SHEETS.includes(sheet)) die(`--sheet должен быть: ${VACANCY_SHEETS.join(', ')}`);
    if (!a.company || !a.role) die('Нужно --company и --role');
    if (a.status && !STATUSES.includes(a.status)) die(`Неизвестный статус. Допустимые: ${STATUSES.join(', ')}`);
    const bl = findBlacklisted(a.company);
    if (bl && a.force !== 'true') { console.log(`BLACKLISTED: ${bl.company} — ${bl.reason}`); process.exit(3); }
    const d = findDuplicate(a);
    if (d && a.force !== 'true') { console.log(`DUPLICATE: ${d.id} [${d._sheet}] ${d.company} — ${d.role}`); process.exit(2); }
    if (a.force !== 'true') staleCheck({ posted: a.date_posted });

    const ids = new Set(allVacancies().map(r => r.id));
    const base = `${today().replace(/-/g, '')}-${slug(normCompany(a.company) || a.company, 20)}-${slug(a.role, 28)}`;
    let id = base, n = 2;
    while (ids.has(id)) id = `${base}-${n++}`;

    const rec = Object.fromEntries(VACANCY_COLS.map(c => [c, '']));
    for (const c of VACANCY_COLS) if (a[c] !== undefined) rec[c] = val(a[c]);
    Object.assign(rec, { id, date_found: rec.date_found || today(), status: rec.status || 'new' });
    const rows = load(sheet); rows.push(rec); save(sheet, rows);
    console.log(`ADDED: ${id} [${sheet}]`);
  },

  update(a) {
    if (!a.id) die('Нужно --id');
    if (a.status && !STATUSES.includes(a.status)) die(`Неизвестный статус. Допустимые: ${STATUSES.join(', ')}`);
    for (const s of VACANCY_SHEETS) {
      const rows = load(s);
      const r = rows.find(x => x.id === a.id);
      if (!r) continue;
      const changed = [];
      for (const c of VACANCY_COLS) {
        if (c === 'id' || a[c] === undefined) continue;
        if (c === 'notes' && a.append === 'true' && r.notes) r.notes += ' | ' + val(a[c]);
        else r[c] = val(a[c]);
        changed.push(`${c}=${r[c]}`);
      }
      // перенос между листами
      if (a.move_to && a.move_to !== s) {
        if (!VACANCY_SHEETS.includes(a.move_to)) die(`--move-to: ${VACANCY_SHEETS.join(', ')}`);
        save(s, rows.filter(x => x.id !== a.id));
        const dst = load(a.move_to); dst.push(r); save(a.move_to, dst);
        changed.push(`sheet=${a.move_to}`);
      } else save(s, rows);
      console.log(`UPDATED: ${a.id} ${changed.join(' ')}`);
      return;
    }
    die(`Не найдено: ${a.id}`);
  },

  log(a) {
    if (!a.id || !a.summary) die('Нужно --id и --summary');
    const v = allVacancies().find(r => r.id === a.id);
    if (!v && a.id !== '-') die(`Не найдено: ${a.id} (для сообщений без вакансии используй --id - --company "...")`);
    const rows = load('history');
    rows.push({
      date: val(a.date || 'today'), id: a.id, company: v ? v.company : (a.company || ''),
      channel: a.channel || '', direction: a.direction || '', summary: a.summary,
    });
    save('history', rows);
    console.log(`LOGGED: ${a.id} ${a.channel || ''} ${a.direction || ''}`);
  },

  list(a) {
    let rows = a.sheet ? load(a.sheet).map(r => ({ ...r, _sheet: a.sheet })) : allVacancies();
    if (a.status) { const st = a.status.split(','); rows = rows.filter(r => st.includes(r.status)); }
    if (a.company) { const n = normCompany(a.company); rows = rows.filter(r => normCompany(r.company).includes(n)); }
    if (a.min_match) rows = rows.filter(r => Number(r.stack_match) >= Number(a.min_match));
    if (a.older_than) {
      const lim = Date.now() - Number(a.older_than) * 864e5;
      rows = rows.filter(r => { const d = r.date_applied || r.date_found; return d && Date.parse(d) < lim; });
    }
    rows.sort((x, y) => (Number(y.stack_match) || 0) - (Number(x.stack_match) || 0));
    if (a.json === 'true') { console.log(JSON.stringify(rows, null, 2)); return; }
    if (!rows.length) { console.log('Пусто'); return; }
    for (const r of rows) {
      console.log(`${r.id} | ${r._sheet} | ${r.status} | ${r.stack_match || '-'} | ${r.company} — ${r.role} | ${r.salary || ''} | ${r.url}`);
    }
    console.log(`Всего: ${rows.length}`);
  },

  stats() {
    const rows = allVacancies();
    const by = {};
    for (const r of rows) by[r.status || '?'] = (by[r.status || '?'] || 0) + 1;
    console.log(`Вакансий: ${rows.length} (full-time: ${load('full-time').length}, remote: ${load('remote').length})`);
    for (const s of STATUSES) if (by[s]) console.log(`  ${s}: ${by[s]}`);
    const applied = rows.filter(r => r.date_applied).length;
    const responded = rows.filter(r => ['replied', 'interview', 'test_task', 'offer', 'rejected'].includes(r.status)).length;
    if (applied) console.log(`Откликов: ${applied}, ответили: ${responded} (${Math.round(responded / applied * 100)}%)`);
    console.log(`Записей в истории: ${load('history').length}, в блэклисте: ${load('blacklist').length}`);
  },

  blacklist(a) {
    if (!a.company) die('Нужно --company');
    const rows = load('blacklist');
    if (rows.some(b => normCompany(b.company) === normCompany(a.company))) { console.log('Уже в блэклисте'); return; }
    rows.push({ company: a.company, reason: a.reason || '', date_added: today() });
    save('blacklist', rows);
    console.log(`BLACKLISTED: ${a.company}`);
  },

  unblacklist(a) {
    if (!a.company) die('Нужно --company');
    const rows = load('blacklist');
    const left = rows.filter(b => normCompany(b.company) !== normCompany(a.company));
    if (left.length === rows.length) { console.log('Не найдено в блэклисте'); return; }
    save('blacklist', left);
    console.log(`UNBLACKLISTED: ${a.company}`);
  },

  init() {
    for (const s of Object.keys(SHEETS)) {
      const p = path.join(DIR, SHEETS[s].file);
      if (!fs.existsSync(p)) { save(s, []); console.log(`created ${SHEETS[s].file}`); }
    }
  },
};

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || !cmds[cmd]) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(cmd ? 1 : 0);
}
cmds[cmd](parseArgs(rest));
