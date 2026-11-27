// HTML-шаблон CV. Одна колонка, обычный текст, без таблиц и иконок —
// так резюме нормально читают ATS-системы и AI-скрининг.

const L = {
  en: { summary: 'Summary', skills: 'Skills', experience: 'Experience', projects: 'Projects',
    education: 'Education', languages: 'Languages', extra: 'Additional', present: 'Present', stack: 'Stack',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
  ru: { summary: 'О себе', skills: 'Навыки', experience: 'Опыт работы', projects: 'Проекты',
    education: 'Образование', languages: 'Языки', extra: 'Дополнительно', present: 'н. в.', stack: 'Стек',
    months: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'] },
};

const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function fmtDate(d, t) {
  if (!d) return '';
  if (/^(present|now|н\.? ?в\.?|current)$/i.test(d)) return t.present;
  const m = /^(\d{4})-(\d{1,2})/.exec(d);
  return m ? `${t.months[Number(m[2]) - 1]} ${m[1]}` : e(d);
}
const range = (a, b, t) => [fmtDate(a, t), fmtDate(b, t)].filter(Boolean).join(' – ');

function link(v) {
  if (!v) return '';
  if (v.includes('@') && !v.startsWith('@') && !v.includes('/')) return `<a href="mailto:${e(v)}">${e(v)}</a>`;
  if (v.startsWith('@')) return `<a href="https://t.me/${e(v.slice(1))}">${e(v)}</a>`;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(v) || /^https?:/i.test(v)) {
    const href = /^https?:/i.test(v) ? v : `https://${v}`;
    return `<a href="${e(href)}">${e(v.replace(/^https?:\/\//, ''))}</a>`;
  }
  return e(v);
}

export function render(cv, { photoSrc } = {}) {
  const t = L[cv.lang] || L.en;
  const c = cv.contacts || {};
  // каждый контакт: неразрывный блок (телефон и ссылки не переносятся посередине), перенос только между контактами
  const nb = s => String(s).replace(/ /g, ' ');
  const items = [c.location && e(nb(c.location)), ...['email', 'phone', 'telegram', 'linkedin', 'github', 'website']
    .map(k => (k === 'phone' && c[k]) ? e(nb(c[k])) : link(c[k]))].filter(Boolean);
  const contacts = items.map(i => `<span class="ci">${i}</span>`).join('');
  const section = (title, body) => body ? `<section><h2>${title}</h2>${body}</section>` : '';
  const list = a => (a || []).filter(Boolean);

  const skills = list(cv.skills).length
    ? `<ul class="skills">${cv.skills.map(s => `<li><b>${e(s.group)}:</b> ${list(s.items).map(e).join(', ')}</li>`).join('')}</ul>` : '';

  const exp = list(cv.experience).map(x => `
    <div class="item">
      <div class="row"><div><span class="role">${e(x.role)}</span> — <span class="org">${e(x.company)}</span>${x.location ? `<span class="muted">, ${e(x.location)}</span>` : ''}</div>
      <div class="date">${range(x.start, x.end, t)}</div></div>
      ${list(x.bullets).length ? `<ul>${x.bullets.map(b => `<li>${e(b)}</li>`).join('')}</ul>` : ''}
      ${list(x.stack).length ? `<div class="stack"><b>${t.stack}:</b> ${x.stack.map(e).join(', ')}</div>` : ''}
    </div>`).join('');

  const projects = list(cv.projects).map(p => `
    <div class="item">
      <div class="row"><div><span class="role">${e(p.name)}</span>${p.url ? ` — ${link(p.url)}` : ''}</div><div class="date">${range(p.start, p.end, t)}</div></div>
      ${p.description ? `<p>${e(p.description)}</p>` : ''}
      ${list(p.bullets).length ? `<ul>${p.bullets.map(b => `<li>${e(b)}</li>`).join('')}</ul>` : ''}
      ${list(p.stack).length ? `<div class="stack"><b>${t.stack}:</b> ${p.stack.map(e).join(', ')}</div>` : ''}
    </div>`).join('');

  const edu = list(cv.education).map(x => `
    <div class="item"><div class="row"><div><span class="role">${e(x.degree)}</span> — <span class="org">${e(x.institution)}</span></div>
    <div class="date">${range(x.start, x.end, t)}</div></div></div>`).join('');

  const langs = list(cv.languages).length ? `<p>${cv.languages.map(l => `${e(l.name)} — ${e(l.level)}`).join(' · ')}</p>` : '';
  const extra = list(cv.extra).length ? `<ul>${cv.extra.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '';

  return `<!DOCTYPE html>
<html lang="${cv.lang || 'en'}"><head><meta charset="utf-8">
<title>${e(cv.name)} — CV</title>
<style>
  @page { size: A4; margin: 14mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, "Helvetica Neue", sans-serif; font-size: 10.5pt; line-height: 1.38; color: #1d1d1f; margin: 0; }
  .page { max-width: 180mm; margin: 0 auto; }
  header > div { min-width: 0; }
  header { display: flex; gap: 14px; align-items: center; border-bottom: 1.5px solid #1d1d1f; padding-bottom: 8px; margin-bottom: 4px; }
  header img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; }
  h1 { font-size: 20pt; margin: 0; letter-spacing: -0.3px; }
  .title { font-size: 12pt; font-weight: 600; color: #3a3a3c; margin: 2px 0 4px; }
  .contacts { font-size: 9.5pt; color: #3a3a3c; line-height: 1.5; }
  .contacts { display: flex; flex-wrap: wrap; row-gap: 1px; }
  .ci { white-space: nowrap; }
  .ci:not(:last-child)::after { content: "·"; margin: 0 7px; color: #8e8e93; }
  a { color: inherit; text-decoration: none; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.8px; margin: 12px 0 5px; color: #1d1d1f; border-bottom: 0.5px solid #c7c7cc; padding-bottom: 2px; }
  p { margin: 0 0 4px; }
  ul { margin: 3px 0 0; padding-left: 16px; }
  li { margin: 1px 0; }
  ul.skills { list-style: none; padding: 0; }
  .item { margin-bottom: 8px; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .role { font-weight: 700; }
  .org { font-weight: 600; }
  .muted { color: #636366; }
  .date { color: #636366; font-size: 9.5pt; white-space: nowrap; }
  .stack { font-size: 9.5pt; color: #3a3a3c; margin-top: 2px; }
</style></head>
<body><div class="page">
<header>
  ${photoSrc ? `<img src="${e(photoSrc)}" alt="">` : ''}
  <div><h1>${e(cv.name)}</h1>${cv.title ? `<div class="title">${e(cv.title)}</div>` : ''}<div class="contacts">${contacts}</div></div>
</header>
${section(t.summary, cv.summary ? `<p>${e(cv.summary)}</p>` : '')}
${section(t.skills, skills)}
${section(t.experience, exp)}
${section(t.projects, projects)}
${section(t.education, edu)}
${section(t.languages, langs)}
${section(t.extra, extra)}
</div></body></html>`;
}
