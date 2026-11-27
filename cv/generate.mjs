#!/usr/bin/env node
// CV: JSON -> HTML -> PDF.
//   node cv/generate.mjs <path/to/cv.json> [--html-only]
// Пишет cv.html и cv.pdf рядом с JSON (для base.en.json -> base.en.html / base.en.pdf).
// PDF печатается через установленный Chrome или Edge (puppeteer-core).
// Свой путь к браузеру можно задать в переменной окружения CHROME_PATH.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { render } from './template.mjs';

const args = process.argv.slice(2);
const input = args.find(a => !a.startsWith('--'));
if (!input) { console.error('Использование: node cv/generate.mjs <cv.json> [--html-only]'); process.exit(1); }

const jsonPath = path.resolve(input);
const cv = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const dir = path.dirname(jsonPath);
const stem = path.basename(jsonPath, '.json');
const htmlPath = path.join(dir, `${stem}.html`);
const pdfPath = path.join(dir, `${stem}.pdf`);

// Фото: путь относительно JSON или корня репозитория
let photoSrc = '';
if (cv.photo) {
  const candidates = [path.resolve(dir, cv.photo), path.resolve(process.cwd(), cv.photo)];
  const found = candidates.find(p => fs.existsSync(p));
  if (found) photoSrc = pathToFileURL(found).href;
  else console.warn(`Фото не найдено: ${cv.photo}`);
}

// Предупреждение о незаполненных полях
const todos = JSON.stringify(cv).match(/TODO/g);
if (todos) console.warn(`Внимание: в CV осталось ${todos.length} TODO`);

fs.writeFileSync(htmlPath, render(cv, { photoSrc }), 'utf8');
console.log(`HTML: ${htmlPath}`);
if (args.includes('--html-only')) process.exit(0);

function findBrowser() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const pf = process.env['PROGRAMFILES'] || 'C:\\Program Files';
  const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  const list = {
    win32: [
      `${pf}\\Google\\Chrome\\Application\\chrome.exe`,
      `${pf86}\\Google\\Chrome\\Application\\chrome.exe`,
      `${local}\\Google\\Chrome\\Application\\chrome.exe`,
      `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`,
      `${pf}\\Microsoft\\Edge\\Application\\msedge.exe`,
    ],
    darwin: [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'],
  }[process.platform] || [];
  return list.find(p => p && fs.existsSync(p));
}

let puppeteer;
try { puppeteer = (await import('puppeteer-core')).default; }
catch { console.error('Нет puppeteer-core. Выполни в корне репозитория: npm install'); process.exit(1); }

const executablePath = findBrowser();
if (!executablePath) { console.error('Не найден Chrome/Edge. Укажи путь в CHROME_PATH или используй --html-only и печать в PDF из браузера.'); process.exit(1); }

const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true });
  const pages = await page.evaluate(() => Math.ceil(document.body.scrollHeight / (297 / 25.4 * 96 - 2 * 14 / 25.4 * 96)));
  console.log(`PDF:  ${pdfPath} (~${pages} стр.)`);
  if (pages > 2) console.warn('CV длиннее 2 страниц — стоит сократить.');
} finally {
  await browser.close();
}
