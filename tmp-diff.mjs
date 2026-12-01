import fs from 'fs';
const have = new Set();
for (const f of fs.readdirSync('tracker')) {
  if (!f.endsWith('.csv')) continue;
  for (const m of fs.readFileSync('tracker/' + f, 'utf8').matchAll(/hirify\.me\/jobs\/(\d+)/g)) have.add(m[1]);
}
const ids = process.argv[2].split(',');
console.log(ids.filter(i => !have.has(i)).join(','));
