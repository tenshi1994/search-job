# Linear: Senior / Staff Fullstack Engineer (TypeScript), match 68

| | |
|---|---|
| Вакансия | https://hirify.me/jobs/1504283 |
| Подача | страница вакансии Linear (кнопка Apply из Hirify) |
| Формат | remote, US/Europe (Армения под вопросом), зарплата не указана |
| CV | `applications/2026-11-30/20261130-linear-senior-staff-fullstack-engin/Grisha_Barseghyan_CV.pdf` |
| Заметки | GraphQL (знаю/использовал), Postgres в продакшене есть. Регион: открыты для US и Европы, в письме спрашиваю про Армению. Форму не заполнял в браузере, отправка за мной |

## Сопроводительное
Hi, I'm a Senior Fullstack Developer with 12 years of experience, mostly TypeScript, Node.js (NestJS) and React/Next.js. For a forex and prop-trading CRM used by dozens of brokers I built end-to-end features across PostgreSQL models, REST APIs and the UI, with Redis queues, Socket.io real-time updates and Grafana/Sentry monitoring in production. I also use Claude and Cursor daily. I'm based in Yerevan, Armenia (UTC+4), working remotely, available immediately. I saw the role is open to US and Europe, could you tell me if Armenia works? Happy to tell you more about my experience on a call.

Grisha Barseghyan · Telegram @tenshiok · http://linkedin.com/in/grisha-barseghyan-3a3984147

## Ответы
Ожидаемая зарплата: от $3000/мес. Готов выйти сразу. Живу в Ереване, Армения (UTC+4), спонсорство не требуется.

## Вопросы у них:
1. Tell us about a complex project you led end to end. What problem were you solving, what decisions and tradeoffs did you make, and what was the impact?

### Ответ (проверь детали: цифр и «led» в профиле нет, писал только то, что там записано)
Complex project: the second-generation platform of a Forex / Prop Firm CRM (admin and trader portal on Angular, API on Node.js/NestJS), which I worked on from 2023 as a senior fullstack developer. The product serves brokers and prop firms in 135 countries, at peak 40+ brokers with client bases from under 2,000 to 80,000+ traders. One of my parts was the loyalty program and bonus systems: trader levels by monthly trading volume, points, cashback, deposit bonuses, refer-a-friend, trading contests, plus reports and email notifications. The main problem was that every broker wanted different rules, so the rules had to be configurable and money-related logic had to stay correct, with background jobs on Redis queues (Bull) for calculations and mailings. I also took over the reworked withdrawal flow (large withdrawals, checks, bank details, financial notifications), and handled deployment and releases on CentOS servers. Tradeoff: I chose predictable, queue-based processing over real-time calculations, so heavy jobs didn't slow down the platform for other brokers. Impact: brokers used these systems to keep and engage traders, and the platform supported dozens of brokers in production.
