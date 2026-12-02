import fs from 'fs';
const p = 'applications/2026-12-02/run-5/20261202-meteorops-senior-fullstack-engineer-no/cv.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
const k = j.experience[0];
k.bullets = [k.bullets[0], k.bullets[1], k.bullets[4], k.bullets[5], k.bullets[2]];
for (const e of j.experience) {
  if (e.company === 'Cryptorobotics') e.bullets = e.bullets.slice(0, 2);
  if (e.company === 'Academy of Development') e.bullets = e.bullets.slice(0, 1);
  if (e.company === 'Freelance') e.bullets = e.bullets.slice(0, 1);
  if (e.company === 'Tymlez') e.bullets = e.bullets.slice(0, 1);
}
fs.writeFileSync(p, JSON.stringify(j, null, 2));
