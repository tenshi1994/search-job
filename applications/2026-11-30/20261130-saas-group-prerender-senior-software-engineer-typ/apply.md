# saas.group (Prerender): Senior Software Engineer (TypeScript/Node.js), match 70

| | |
|---|---|
| Вакансия | https://hirify.me/jobs/1510185 |
| Подача | https://job-boards.eu.greenhouse.io/saasgroup/jobs/5004969101 (Greenhouse). Форму я не открывал и не заполнял |
| Формат | remote, only Europe (проверь, берут ли из Армении), full-time, вилка не указана |
| CV | `applications/2026-11-30/20261130-saas-group-prerender-senior-software-engineer-typ/Grisha_Barseghyan_CV.pdf` |
| Заметки | Node/TS, AWS, TDD, XP, pair programming. Вопросы формы Greenhouse неизвестны: если будет вопрос про страну, право работать, зарплату, ответь сам по профилю |

## Сопроводительное
Hi, I'm a Senior Backend / Full Stack Developer with 12 years of experience, mostly TypeScript and Node.js (NestJS, Express). At Kenmore I built the API for a forex CRM used by 40+ brokers: queues on Bull and Redis, third-party integrations, GitLab CI/CD, monitoring and production incident handling, and I did code review and mentored junior engineers. I test with PHPUnit and Mocha/Chai, work with PostgreSQL, MySQL, MongoDB, Docker and AWS, and use Cursor and Claude daily. I'm based in Yerevan, Armenia (UTC+4) and available immediately. Happy to tell you more about my experience on a call.

Grisha Barseghyan · Telegram @tenshiok · http://linkedin.com/in/grisha-barseghyan-3a3984147

## Ответы
Ожидаемая зарплата (если спросят): от $3000/мес. Готов выйти сразу. Ереван, Армения (UTC+4).

## Вопросы у них:
1.Tell us about a time you influenced the direction of a product or feature. *
2. Describe a technical decision you made that balanced trade-offs between speed and quality. *
3. What’s something non-obvious you’ve done that improved how your team worked or delivered software? *
4. What is your annual compensation expectation in EUR?*

## Ответы на вопросы формы (черновик, проверь п. 1 и 3: формулировки опираются на факты профиля, мотивы решений мои)

**1. Tell us about a time you influenced the direction of a product or feature.**
At Kenmore I worked on the withdrawal flow of our forex CRM, which brokers used for payouts to traders. The rework had to cover large withdrawals, verification checks, bank details and financial notifications. I pushed for building the checks and notifications into the flow itself instead of leaving them as manual follow-up work for support, and the feature shipped that way. It made payouts more predictable for brokers and removed a class of manual cases.

**2. Describe a technical decision you made that balanced trade-offs between speed and quality.**
For several corporate sites and landing pages I built a reusable Yii2 admin module for inline content editing, with multilingual content stored in JSON configs. The trade-off was a slower first site, because I built a generic module instead of a one-off admin, but every next site was much faster. I kept it as an internal tool and did not polish it for publishing, because the value was in reuse, not in a public library.

**3. What's something non-obvious you've done that improved how your team worked or delivered software?**
Besides regular features, I wrote scripts for bulk updates of MT4 accounts and for report exports, so those repeated operations stopped being manual work. I also did code reviews and mentored junior developers, and I handled environments and releases on our CentOS servers, which kept deployments predictable.

**4. What is your annual compensation expectation in EUR?**
About 34,000 EUR per year (roughly 3,000 USD per month), open to discussion.

