# Rostro Group: шпаргалка к созвону с HR, 10.12.2026, 30 минут

Вакансия: Senior Full-Stack Laravel Developer (JD лежит рядом: `rostro-job-description.pdf`). Подбор для Rostro, контракт и оплата идут через Alfa Labs. Созвон 10.12.2026, 16:45-17:15 по Еревану (UTC+4), приглашение от Yana получено. Ссылка в приглашении.

Это разговор с HR, не технический экзамен. Скорее всего спросят про опыт, английский, формат работы и деньги. Технику могут тронуть коротко. Говори медленно и простыми фразами. Если не понял вопрос, переспроси.

## 1. Рассказ о себе (1-2 минуты)

> Hi, thanks for your time. I'm Grisha, a full-stack developer from Yerevan with 12 years of experience.
>
> For the last few years I worked at Kenmore Design. It's a forex and prop-trading CRM, and at its peak more than 40 brokers used it. I built payment and withdrawal flows, KYC with SumSub, and bonus and loyalty systems. I also worked with MetaTrader 4 and 5 and cTrader.
>
> My main stack is PHP with Laravel, and Node.js with NestJS. On the frontend I use TypeScript with Angular and React, and I started in the jQuery days, so I know that code well. I also did code review and helped juniors at Kenmore.
>
> I'm looking for a full-time remote role in fintech, and I can start right away.

## 2. Почему эта вакансия

> The role is close to what I did at Kenmore: trading platforms, client portals, integrations with MetaTrader. And Laravel with PostgreSQL and Redis is a stack I know well. I'd like to stay in fintech and take on more responsibility for how things are built.

Про Rostro лучше сказать пару слов по факту: посмотри rostro.com перед звонком и выбери одну вещь, которая реально зацепила. Не придумывай то, чего не увидел на сайте.

## 3. Деньги, контракт, формат

Ставка:
> I'm looking for 4000 USD per month, B2B. I'm open to talk about it.

Контракт и оплата (задай как вопрос, это важно):
> I understand Rostro is the client, but the contract and payments go through Alfa Labs. Is that right? Is it a B2B contract with Alfa Labs, and in which currency do you pay?

Часы работы (в JD: 8:30-17:30 local time):
> The job description says 8:30 to 5:30 local time. Which time zone is that? I'm in Yerevan, UTC+4, and I can adjust my hours to fit.

Когда выйти:
> Right away.

## 4. Английский

> My English is B1 to B2. I use it every day with clients and in my team, so calls are fine for me. If I miss a word, I'll ask.

## 5. Если спросят по технике

Каждый ответ короткий. Углубляться не нужно, а чего не знаешь, так и говори.

**Laravel, PostgreSQL, Redis, Docker.** Это опыт Aduna (Lovata, 2020): Laravel 8 на PHP 8, PostgreSQL, Redis, Docker и Sail, Sanctum и Spatie Permission, версионируемое REST API, PHPUnit и PHPStan. Redis использовал для кэша, очередей и Pub/Sub.
> On Aduna I built the backend on Laravel 8 with PostgreSQL and Redis, in Docker. I wrote versioned REST APIs with Sanctum for auth, and the code was checked with PHPUnit and PHPStan.

**WebSocket.** Socket.io и Redis Pub/Sub (BibeCoffee, Cryptorobotics).
> I've used Socket.io with Redis Pub/Sub for real-time notifications.

**jQuery и frontend.** jQuery много писал в ранних проектах, React и Angular в последних. Конкретную миграцию jQuery на компоненты я не называю, пока ты не подтвердил, что она была.
> I wrote a lot of jQuery in my earlier projects, and for the last several years I've worked with Angular and React. So I know both sides of the move.

**Интеграции с торговыми платформами.**
> At Kenmore I worked with MetaTrader 4 and 5 and cTrader. For example, I wrote scripts for bulk updates of MT4 accounts and built payment and withdrawal flows around them.

**Kafka.** Не использовал в production. В профиле она числится как «знаком».
> I haven't run Kafka in production. For queues I used Bull and RabbitMQ, so I know how consumers, retries and idempotency work. I'd learn Kafka fast.

**SOAP, XML, WSDL.** Работал, но давно. Проект и год: TODO, нужны от тебя. Без них говори так:
> I've worked with SOAP and XML services, but it was a long time ago, so I'd need a short refresher. In PHP I'd use SoapClient with the WSDL.

**Iress.** Не использовал.
> I haven't worked with Iress, but I've integrated other trading platforms, and the approach is similar.

**Valkey.** Не использовал, это форк Redis.
> I haven't used Valkey directly. As far as I know it's compatible with Redis, which I've used in production.

**SOC 2 и ISO 27001.** Формально не работал. Не выдумывай аудиты.
> I haven't been through a formal SOC 2 or ISO audit. I worked with code review and CI in GitLab, and I follow basic security practice.

**OWASP Top 10.** Конкретных проектов по безопасности в профиле нет. Ответь общими практиками (валидация ввода, права доступа, хранение секретов) и признай, что глубоких деталей не помнишь. Если назовёшь реальный случай, скажи мне, и я допишу сюда.

**Лидерство и оценка задач.** В профиле есть code review и менторинг джунов на Kenmore. Про оценку сроков и техническое планирование фактов нет: TODO, расскажи, что делал, и я добавлю.
> At Kenmore I reviewed code and helped junior developers.

## 6. Самый сложный проект (если попросят пример)

> At Kenmore I reworked withdrawals: large withdrawals, checks, bank details and finance notifications. I added status checks, so a repeated callback doesn't process the same payment twice.

## 7. Твои вопросы к HR (выбери 3-4)

1. What does the team look like: size, who I'd report to, who I'd work with?
2. Which time zone are the working hours in, and is the role fully remote?
3. How is the contract set up through Alfa Labs, and in which currency do you pay?
4. What does the next step look like: a technical interview, a test task, or a talk with the Development Manager?
5. What would the first three months look like? Is the jQuery migration already planned?

## 8. Чего не говорить

* Цифры нагрузки (RPS) и годы опыта на технологиях, которых нет в профиле.
* Kafka, Iress, SOC 2: не преувеличивать. Лучше честное «не использовал» и «быстро освою».
* Про Python и FastAPI только «изучаю, личные проекты», если спросят.
* Тестовое задание и условия от своего имени не принимай. Скажи «обсудим после звонка» и сообщи мне.

## 9. До звонка

* Спроси у Yana время и часовой пояс звонка, ссылку на встречу.
* Посмотри rostro.com и выбери одну вещь для ответа «почему мы».
* Открой Google Meet за 5 минут, проверь микрофон и камеру.
* Тебе нужно дать мне ответы: SOAP (проект, год, что делал), оценка и планирование задач, были ли миграции с jQuery, есть ли диплом. Я допишу это сюда.
