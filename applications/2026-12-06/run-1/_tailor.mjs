import fs from 'node:fs';
const [,, d, lang, variant]=process.argv;
const cv=JSON.parse(fs.readFileSync(`cv/base.${lang}.json`,'utf8'));
if(variant==='hireway'){
 cv.title='Senior Frontend-разработчик (React · TypeScript · Next.js · Angular)';
 cv.summary='Fullstack-разработчик с 12 годами опыта, последние годы в основном фронтенд: админка и портал трейдера для forex CRM на Angular и React, API к ним на Node.js и NestJS. Работаю с TypeScript, React, Next.js, REST API и WebSocket (Socket.io). Веду code review и менторю джунов, раскладываю задачи на части и оцениваю сроки. Каждый день пользуюсь Cursor и Claude.';
 cv.skills[1].items=['React','TypeScript','JavaScript (ES6+)','Next.js','Angular','Vue.js','HTML5','CSS3','React Native (learning)'];
 cv.skills[0].items=['Node.js','NestJS','Express','проектирование REST API','WebSocket (Socket.io)','PHP','Laravel','Swagger'];
 cv.skills.push(cv.skills.shift()); // frontend first below
 const fe=cv.skills.find(s=>s.items.includes('React')); cv.skills=[fe,...cv.skills.filter(s=>s!==fe)];
}else{
 cv.title='Full Stack Developer (React · TypeScript · Node.js · NestJS · SQL)';
 cv.summary='Full Stack Developer with 12 years of experience building web platforms, CRMs and APIs. Daily work in React, TypeScript and Node.js (NestJS, Express) on top of PostgreSQL and MySQL, with REST API design, CI/CD pipelines and code reviews. Built trader portals and admin panels for forex CRM systems, with payments, KYC and third-party integrations. Care about web performance and security, and use Cursor and Claude every day.';
 const fe=cv.skills[1]; fe.items=['React','TypeScript','Next.js','Angular','Vue.js','React Native (learning)'];
 cv.skills[0].items=['Node.js','NestJS','Express','REST API design','Swagger','PHP','Laravel','Python (learning)'];
 cv.skills=[fe,cv.skills[0],...cv.skills.slice(2)];
}
fs.writeFileSync(d+'/cv.json',JSON.stringify(cv,null,2));
