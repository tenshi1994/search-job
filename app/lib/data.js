// Слой данных: чтение CSV напрямую, запись только через tracker/tracker.mjs.
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { readTable } = require('./csv');

const ROOT = path.resolve(__dirname, '..', '..');
const TRACKER = path.join(ROOT, 'tracker');
const TRACKER_CLI = path.join(TRACKER, 'tracker.mjs');
const QUEUE_FILE = path.join(ROOT, 'app', 'queue', 'questions.json');

function loadQuestions() {
  try { return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8')); } catch { return []; }
}

function loadAll() {
  const vac = (sheet, file) => readTable(path.join(TRACKER, file)).map(v => ({ ...v, sheet }));
  return {
    vacancies: [...vac('full-time', 'full-time.csv'), ...vac('remote', 'remote.csv')],
    history: readTable(path.join(TRACKER, 'history.csv')),
    blacklist: readTable(path.join(TRACKER, 'blacklist.csv')),
    questions: loadQuestions(),
  };
}

// Запуск tracker.mjs тем же бинарём (Electron как Node)
function runTracker(args) {
  return new Promise(resolve => {
    execFile(process.execPath, [TRACKER_CLI, ...args], {
      cwd: ROOT, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, windowsHide: true,
    }, (err, stdout, stderr) => resolve({
      code: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
      out: String(stdout).trim(), err: String(stderr).trim(),
    }));
  });
}

const flags = obj => Object.entries(obj).flatMap(([k, v]) => ['--' + k, String(v)]);

module.exports = {
  ROOT, TRACKER, QUEUE_FILE, loadAll, runTracker,
  updateVacancy: (id, fields) => runTracker(['update', '--id', id, ...flags(fields)]),
  addBlacklist: (company, reason) => runTracker(['blacklist', '--company', company, '--reason', reason]),
  logHistory: (id, channel, direction, summary) =>
    runTracker(['log', '--id', id, '--channel', channel, '--direction', direction, '--summary', summary]),
};
