// Отметки в файлах checklists/<дата>.md: «Отправил (дата)» / «Пропускаю: причина».
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./data');

const DIR = path.join(ROOT, 'checklists');

function keysOf(v) {
  const base = String(v.folder || '').replace(/[\\]/g, '/').replace(/[/]+$/, '').split('/').pop();
  return [v.id, base].filter(Boolean);
}

// Возвращает относительный путь файла чеклиста, где проставлена отметка (или null)
function mark(v, action, { date, reason } = {}) {
  if (!fs.existsSync(DIR)) return null;
  const keys = keysOf(v);
  const files = fs.readdirSync(DIR).filter(f => /^\d{4}-\d{2}-\d{2}\.md$/.test(f)).sort().reverse();
  for (const f of files) {
    const full = path.join(DIR, f);
    const eol = fs.readFileSync(full, 'utf8').includes('\r\n') ? '\r\n' : '\n';
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    let hit = false;
    for (let i = 0; i < lines.length; i++) {
      let L = lines[i];
      if (!/Пропускаю/.test(L)) continue;
      // id/папка могут стоять не в строке с чекбоксом, а ниже в блоке вакансии (до следующего чекбокса или заголовка)
      let block = L;
      for (let j = i + 1; j < lines.length && !/Пропускаю/.test(lines[j]) && !/^#{1,6}\s/.test(lines[j]); j++) block += '\n' + lines[j];
      if (!keys.some(k => block.includes(k))) continue;
      if (action === 'sent') L = L.replace(/\[ \](\s*Отправ\S*)/, (_m, w) => `[x]${w} (${date})`);
      else L = L.replace(/\[ \](\s*Пропускаю)/, (_m, w) => `[x]${w}: ${String(reason || 'без причины').replace(/[\r\n]+/g, ' ')}`);
      if (L === lines[i]) continue;
      L = L.replace(/^(\s*- )\[ \]( \*\*)/, '$1[x]$2');
      lines[i] = L; hit = true;
    }
    if (hit) { fs.writeFileSync(full, lines.join(eol)); return 'checklists/' + f; }
  }
  return null;
}

module.exports = { mark };
