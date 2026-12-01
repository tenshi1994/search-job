const { contextBridge, ipcRenderer } = require('electron');

const inv = ch => (...a) => ipcRenderer.invoke(ch, ...a);
const on = ch => cb => ipcRenderer.on(ch, (_e, p) => cb(p));

contextBridge.exposeInMainWorld('api', {
  load: inv('data:load'),
  updateVacancy: inv('vacancy:update'),
  history: inv('vacancy:history'),
  addBlacklist: inv('blacklist:add'),
  removeBlacklist: inv('blacklist:remove'),
  sent: inv('checklist:sent'),
  skip: inv('checklist:skip'),
  readDoc: inv('doc:read'),
  folderFiles: inv('folder:files'),
  openPath: inv('open:path'),
  openUrl: inv('open:url'),
  answer: inv('questions:answer'),
  skipQuestion: inv('questions:skip'),
  addReminder: inv('reminders:add'),
  doneReminder: inv('reminders:done'),
  removeReminder: inv('reminders:remove'),
  runState: inv('run:state'),
  hunt: inv('run:hunt'),
  sync: inv('run:sync'),
  inbox: inv('run:inbox'),
  prepare: inv('run:prepare'),
  custom: inv('run:custom'),
  resume: inv('run:resume'),
  stop: inv('run:stop'),
  onChanged: on('data:changed'),
  onLog: on('run:log'),
  onStarted: on('run:started'),
  onDone: on('run:done'),
});
