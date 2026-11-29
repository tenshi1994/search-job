# Utorg: Senior Full-Stack Engineer (Frontend-focused, AI-first), match 72

| | |
|---|---|
| Вакансия | https://hirify.me/jobs/1502980-senior-fullstack-frontend-ai |
| Подача | https://utorg.teamtailor.com/jobs/8491230-senior-full-stack-engineer-frontend-focused-ai-first (кнопка «Apply for this job») |
| Формат | Fully remote, fulltime, вилка не указана |
| CV | `applications/2026-11-29/20261129-utorg-senior-full-stack-engineer-f/Grisha_Barseghyan_CV.pdf` |
| Заметки | **Добавлено вне резюме: Playwright, Vitest («знаком»).** В стеке есть Java-сервисы (у меня нет Java), React не основной фронт. Форму не заполнял, отправка за мной |

## Сопроводительное (English)
Hi, I am applying for the Senior Full-Stack Engineer role. I have 12 years of commercial development: TypeScript, React, Angular and Next.js on the frontend, Node.js (NestJS) and PostgreSQL on the backend. At Kenmore Design I built withdrawal flows for brokerage platforms, the SumSub AutoKYC integration, bonus systems and integrations (HubSpot, CampaignMonitor), and earlier the interfaces of a crypto exchange trading terminal. I use AI tools (Claude, Cursor) every day: I set the task, verify the result and review the agent code. I am based in Yerevan, Armenia (UTC+4), working remotely, available immediately. Happy to tell you more about my experience on a call.

Grisha Barseghyan · Telegram @tenshiok · http://linkedin.com/in/grisha-barseghyan-3a3984147

## Вопросы формы (ответы на английском, вставлять как есть)
Ожидаемая зарплата, если спросят: от $3000/мес.

**1. How many years of professional experience do you have building production applications with React and TypeScript?**
About 5 years of TypeScript overall. I have used React commercially on and off since 2018 (cloud crypto trading terminal at Cryptorobotics, then client-facing parts at Kenmore Design), and in recent years my main frontend framework was Angular, so React is not my only frontend.

**2. How many years of professional experience do you have writing and maintaining automated end-to-end tests with Playwright or a similar tool?**
Limited. I wrote E2E tests with Mocha, Chai and Nightmare at Tymlez (2017-2018), and I am familiar with Playwright, but I have no multi-year production experience with it. I mostly cover logic with unit and integration tests (PHPUnit, Mocha) and code review.

**3. How do you use agentic AI tools (Claude Code, Codex, Cursor agent mode or similar) in your daily development work? Please be specific:**
I use Claude and Cursor every day. Typical flow: I write a clear task with constraints and the files involved, let the agent make a plan and a first implementation, then I read the whole diff like a pull request from a junior, run the type checks and tests, and ask for fixes. I use it for boilerplate, refactoring across several files, writing tests, exploring unfamiliar code and drafting integrations. I keep architecture, naming and the final decisions for myself, and I do not merge what I did not read.

**4. How do you set up context for the agent (e.g. CLAUDE.md / AGENTS.md, your own skills, commands or subagents)? Give an example of what is in them.**
In my own project (a job-search manager run by Claude Code) I keep an AGENTS.md with hard rules (never send anything without my approval, never invent facts, run a duplicate check before adding a record), a profile folder as the single source of truth, and separate skills for each workflow (find vacancies, tailor a CV, prepare an application, sync a spreadsheet). The agent reads the same files every session, so its behavior stays consistent.

**5. Which real tools have you connected to agents via MCP (issue tracker, GitHub, databases, browser, etc.)?**
Browser automation (Claude in Chrome), Google Sheets, Google Drive and Google Docs. I use them in my job-search project to read pages, fill forms up to the submit button and sync a tracker to a spreadsheet.

**6. How do you make the agent prove its work (tests, type checks, browser automation), and do you run agents in parallel or headless (e.g., an AI review bot in CI)?**
I ask the agent to run the tests and type checks and show the output, then check the result myself. In the browser-driven project I verify in the real page (the agent reads the page and I see what will be submitted before anything is sent). I have not set up a headless AI review bot in CI yet, and I mostly run one agent at a time, occasionally a second one for a separate task.

**7. Describe one AI/LLM-powered automation or internal tool you built and actually used: what problem it solved and how it runs.**
A personal job-search manager built around Claude Code. It sweeps job boards in the browser, filters vacancies by my rules, checks duplicates and a blacklist through a small Node.js CLI tracker (CSV files), generates a tailored CV as PDF from a JSON file, drafts cover letters and form answers, and syncs everything to Google Sheets. It runs on demand from the terminal as one command, and it stops before any submit button so I approve each application.

**8. Tell us about one case where the agent got it wrong (invented an API, changed a test instead of the code, went outside the scope, etc.) and how you caught it.**
In the same project the agent checked duplicates by company name only, so it treated a few vacancies as new. The tracker rejected them as duplicates when it tried to add them, and I changed the rule so the check always passes the URL and the role as well. In another case a click on a job board opened the wrong vacancy tab; nothing was submitted because sending requires my explicit approval.

---
Проверь перед отправкой: ответы 2, 5, 6, 8 и 4, 7 опираются на реальный проект /hunt и этот агент, но подставь свои детали, если было иначе (например, MCP в рабочих проектах, годы React). Годы React и Playwright я не придумывал: в профиле только эпизодический React и E2E на Mocha/Nightmare в Tymlez.
