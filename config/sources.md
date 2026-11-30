# Площадки и поисковые ссылки

Агент обходит площадки в этом порядке. Для каждой: открыть ссылку в Chrome,
пройти первые 1–2 страницы, отфильтровать по `profile/application-rules.md`.
Вход в аккаунт делаю я сам (агент не вводит пароли).

## Агрегаторы

### Hirify
https://hirify.me

Ссылка с фильтрами (без junior/trainee, без гибрида/офиса/проектов, удалёнка из Армении, роли Fullstack/Frontend/Backend/Web, без фильтра по навыкам):
https://hirify.me/?excluded_grade=trainee,junior&excluded_work_format=hybrid,onsite&excluded_work_type=project&my_location=armenia&skills_match_type=AND&specializations=fullstack_dev,frontend_dev,backend_dev,web_dev&worldwide_remote=true

Лимит просмотров за заход: 20 (стандартный, счётчик с нуля).

**Обязательно скроллить ленту до конца периода (7 дней).** Лента подгружается порциями, вывод обрезается, поэтому нельзя считать «дальше уже видел». Прокрути страницу до вакансий старше 7 дней (скрипт: scrollTo(bottom) в цикле, пока число ссылок /jobs/ не перестанет расти), собери все id и сравни с id, уже стоящими в трекере (grep hirify.me/jobs/ в tracker/*.csv). Разбирай каждую подходящую вакансию, которой нет в трекере (в том числе с пометкой updated). Пропуск по принципу «выглядит старой» запрещён.

Сортировка «newest»: идти сверху вниз и остановиться на первой вакансии старше 7 дней.
Навыки не отфильтрованы, поэтому стек и чёрный список технологий (Java, Ruby, Kotlin, Tilda, WordPress) проверять в тексте вакансии.

### Hirehi
https://hirehi.ru/vacancies

Фильтры надо ставить самому, чтобы исключить junior/trainee, гибрид/офис и проектную работу.

### HireHi
https://hirehi.ru/vacancies/php,nodejs?format=%D1%83%D0%B4%D0%B0%D0%BB%D1%91%D0%BD%D0%BD%D0%BE

(PHP + Node.js, формат «удалённо».) Проверять, что удалёнка доступна из Армении, а не только из РФ.

## Крупные площадки

### LinkedIn Jobs
Поисковые запросы (по одному на заход):
- `Laravel developer` · Remote · Worldwide
- `Fullstack PHP Vue` · Remote
- `NestJS developer` · Remote
- `Senior Node.js TypeScript` · Remote
Фильтры: Remote, Experience level: Mid-Senior, Date posted: Past week.
Easy Apply — только заполнение, отправка после моего «да».
⚠️ LinkedIn строго относится к автоматизации: минимальный темп.

### hh.ru
Поиск: `Laravel OR NestJS OR "Node.js" OR PHP`, формат работы: удалённо,
опыт: Проверять, что берут кандидатов не из РФ.

### Хабр Карьера
https://career.habr.com/vacancies
Фильтры в интерфейсе: «Можно удалённо», квалификация Middle и Senior,
навыки PHP, Laravel, Node.js, NestJS, Vue.js, React, TypeScript.
Ссылка с фильтрацией: https://career.habr.com/vacancies?remote=true&s[]=2&s[]=3&s[]=82&s[]=4&type=all

### Djinni
https://djinni.co/jobs/
Фильтры: PHP / Node.js / Fullstack, Remote.
Пропускать вакансии с пометкой «Only Ukraine» или без Армении в списке стран.
Ссылка с фильтрацией: https://djinni.co/jobs/?search_type=basic-search&primary_keyword=JavaScript&primary_keyword=Angular&primary_keyword=Markup&primary_keyword=React.js&primary_keyword=Svelte&primary_keyword=Vue.js&primary_keyword=Fullstack&primary_keyword=PHP&primary_keyword=Laravel&primary_keyword=Magento&primary_keyword=Symfony&primary_keyword=Yii&primary_keyword=Node.js&primary_keyword=Drupal&employment=remote

### Wellfound
https://wellfound.com/jobs — Remote, роли Full-Stack / Backend Engineer, локация: open to Armenia / worldwide.

### Сайты компаний
Если вакансия ведёт на ATS компании (Greenhouse, Lever, Ashby, Workable, Teamtailor),
откликаться там, а не через агрегатор.

## Добавить свою площадку

Добавь раздел с названием, ссылкой с фильтрами и особенностями (что проверять).
