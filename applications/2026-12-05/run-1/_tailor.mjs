// usage: node _tailor.mjs <dir> <overrides.json> ; overrides: {lang,title,summary,skills:[[4 arrays]],drop:[companies]}
import fs from 'node:fs';
const [d,o]=process.argv.slice(2);const ov=JSON.parse(fs.readFileSync(o,'utf8'));
const cv=JSON.parse(fs.readFileSync(ov.lang==='ru'?'cv/base.ru.json':'cv/base.en.json','utf8'));
if(ov.title)cv.title=ov.title;if(ov.summary)cv.summary=ov.summary;
if(ov.skills)ov.skills.forEach((a,i)=>cv.skills[i].items=a);
cv.experience=cv.experience.filter(e=>!['HotelInstinct','Tymlez'].includes(e.company));
const f=n=>cv.experience.find(e=>e.company.startsWith(n));
const k=f('Kenmore');const kb=ov.kenmore||[0,1,2,4,5,6];k.bullets=kb.map(i=>k.bullets[i]);
f('Lovata').bullets=f('Lovata').bullets.slice(0,2);f('Cryptorobotics').bullets=f('Cryptorobotics').bullets.slice(0,2);
f('Academy').bullets=f('Academy').bullets.slice(0,1);f('Freelance')&&(f('Freelance').bullets=f('Freelance').bullets.slice(0,1));
fs.writeFileSync(d+'/cv.json',JSON.stringify(cv,null,2));
