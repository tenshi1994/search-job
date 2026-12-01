// Запуск Claude Code в фоне (claude -p, stream-json) и разбор событий для лога в окне.
const { spawn, execFile } = require('node:child_process');
const { EventEmitter } = require('node:events');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..', '..');
const CLAUDE = process.env.CLAUDE_BIN || path.join(process.env.USERPROFILE || '', '.local', 'bin', 'claude.exe');

const SYSTEM_APPEND = [
  'Ты запущен из десктоп-приложения в фоне, без терминала: пользователь не может ответить во время рана.',
  'Правила этого режима (в дополнение к CLAUDE.md и AGENTS.md):',
  '1) Если нужен ответ пользователя (факт без данных в профиле, спорный регион, выбор, обязательное поле формы без данных), НЕ останавливай ран: выполни',
  '   node app/bin/ask.mjs --id <id вакансии> --question "<вопрос по-русски, коротко, с контекстом>" [--field "<поле формы>"] [--options "Вариант 1|Вариант 2"]',
  '   и сразу переходи к следующей вакансии. Вакансия получит статус needs_input сама.',
  '2) Любую отправку (отклик, письмо, сообщение), кроме авто-откликов из AGENTS.md, не выполняй. Вместо этого оставь форму/черновик готовыми и задай вопрос:',
  '   node app/bin/ask.mjs --kind confirm_send --id <id> --question "Отправить: <что и куда уйдёт>?" --options "Да|Нет"',
  '3) Чужие вкладки Chrome не закрывай и не трогай. Свои рабочие вкладки закрывай, кроме вкладок с заполненными формами, которые ждут решения пользователя.',
  '4) Почту (Gmail) не читай. В конце выведи итоговый отчёт по формату из AGENTS.md и скилла.',
].join('\n');

const ALLOWED = [
  'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill',
  'Bash(node:*)', 'Bash(python:*)', 'Bash(git status:*)', 'Bash(git diff:*)', 'Bash(git add:*)', 'Bash(git commit:*)',
  'Bash(ls:*)', 'Bash(cat:*)', 'Bash(grep:*)', 'Bash(mkdir:*)', 'Bash(cp:*)', 'Bash(date:*)', 'Bash(sed:*)', 'Bash(head:*)', 'Bash(tail:*)',
  'mcp__claude-in-chrome', 'mcp__claude_ai_Google_Sheets',
];
const DENIED = ['mcp__claude_ai_Gmail', 'Bash(git push:*)', 'Bash(rm:*)'];

function short(s, n = 160) { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

function describeTool(name, input = {}) {
  if (name === 'Bash') return short(input.command, 200);
  if (name === 'Skill') return 'скилл ' + (input.skill || '');
  if (name === 'Read' || name === 'Write' || name === 'Edit') return short(input.file_path, 160);
  if (name === 'Grep' || name === 'Glob') return short(input.pattern, 120);
  if (name.startsWith('mcp__claude-in-chrome__')) {
    const n = name.replace('mcp__claude-in-chrome__', '');
    return 'Chrome: ' + n + (input.url ? ' ' + short(input.url, 120) : input.action ? ' ' + input.action : '');
  }
  if (name.startsWith('mcp__claude_ai_Google_Sheets__')) return 'Sheets: ' + name.split('__').pop();
  return short(JSON.stringify(input), 120);
}

class Runner extends EventEmitter {
  constructor() { super(); this.proc = null; this.info = null; }

  get running() { return !!this.proc; }

  start({ kind, label, prompt }) {
    if (this.proc) throw new Error('Ран уже идёт');
    if (!fs.existsSync(CLAUDE)) throw new Error('Не найден claude.exe: ' + CLAUDE);
    const args = [
      '-p', '--chrome', '--output-format', 'stream-json', '--verbose',
      '--append-system-prompt', SYSTEM_APPEND,
      '--allowedTools', ...ALLOWED,
      '--disallowedTools', ...DENIED,
    ];
    this.lastText = '';
    this.info = { kind, label, started: new Date().toISOString(), cost: null, turns: null, error: false };
    this.proc = spawn(CLAUDE, args, { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    this.proc.stdin.end(prompt);
    this.emit('log', { t: 'sys', text: `Запуск: ${label}` });

    let buf = '';
    this.proc.stdout.on('data', d => {
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) this.handleLine(line); }
    });
    let err = '';
    this.proc.stderr.on('data', d => { err += d.toString('utf8'); });
    this.proc.on('error', e => this.finish({ error: true, text: String(e.message) }));
    this.proc.on('close', code => {
      if (this.proc) this.finish({ error: code !== 0 && !this.info.result, text: code !== 0 ? short(err, 400) || `код выхода ${code}` : '' });
    });
  }

  handleLine(line) {
    let e; try { e = JSON.parse(line); } catch { return; }
    if (e.type === 'assistant') {
      for (const c of e.message?.content || []) {
        if (c.type === 'text' && c.text?.trim()) { this.lastText = c.text.trim(); this.emit('log', { t: 'text', text: this.lastText }); }
        else if (c.type === 'tool_use') this.emit('log', { t: 'tool', name: c.name, text: describeTool(c.name, c.input) });
      }
    } else if (e.type === 'result') {
      this.info.cost = e.total_cost_usd ?? null;
      this.info.turns = e.num_turns ?? null;
      this.info.result = e.result || '';
      this.info.error = !!e.is_error;
      if (e.result && e.result.trim() !== this.lastText) this.emit('log', { t: 'result', text: e.result });
    }
  }

  finish({ error, text }) {
    const info = { ...this.info, finished: new Date().toISOString(), error: error || this.info.error, errorText: text };
    this.proc = null;
    this.emit('done', info);
  }

  stop() {
    if (!this.proc) return;
    const pid = this.proc.pid;
    this.emit('log', { t: 'sys', text: 'Остановка…' });
    execFile('taskkill', ['/PID', String(pid), '/T', '/F'], () => {});
  }
}

module.exports = { Runner, ROOT };
