// Этап 1: проверка слоя данных. Полноценные экраны будут на этапе 2.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function render() {
  const d = await window.api.load();
  const vs = d.vacancies.slice().sort((a, b) => (+b.stack_match || 0) - (+a.stack_match || 0));
  document.getElementById('stats').textContent =
    `вакансий: ${vs.length} · блэклист: ${d.blacklist.length} · вопросов: ${d.questions.length}`;
  document.getElementById('rows').innerHTML = vs.slice(0, 200).map(v =>
    `<tr><td>${esc(v.company)}</td><td>${esc(v.role)}</td><td>${esc(v.stack_match)}</td><td>${esc(v.status)}</td><td>${esc(v.source)}</td></tr>`
  ).join('');
}

window.api.onChanged(render);
render();
