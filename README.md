# search-job

Поиск работы, делегированный Claude Code. Агент ищет вакансии, оценивает их,
делает CV под каждую, заполняет отклики и ведёт трекер и переписку.
**Отправляю я**: агент всё готовит и ждёт подтверждения.

```
profile/            кто я: опыт и стек, правила отклика, стиль писем, ответы для анкет
config/sources.md   площадки и ссылки с фильтрами
cv/                 базовые CV (en/ru) + генератор PDF
applications/       папки по датам, внутри папка на каждую вакансию: CV, сопроводительное, ответы, переписка
tracker/            CSV-трекер + скрипт + шаблон Google-таблицы
.claude/skills/     скиллы: /setup-profile /find-jobs /tailor-cv /prepare-application /inbox /sync-sheets /hunt
AGENTS.md           главные инструкции и жёсткие правила для агента
```

## Что нужно

- Windows/macOS/Linux, **Node.js 18+**, **Git**
- **Claude Code** (`irm https://claude.ai/install.ps1 | iex` в PowerShell)
- **Google Chrome** или **Edge** с расширением **Claude in Chrome** (Chrome Web Store)
- План Claude Pro / Max / Team / Enterprise: он нужен для Chrome-интеграции в Claude Code,
  вход в Claude Code через `/login`, не по API-ключу

## Установка (один раз)

```powershell
cd $HOME\PhpstormProjects\search-job
npm install
git init
git add -A
git commit -m "init"
# приватный репозиторий на GitHub (нужен gh CLI, либо создай репо вручную)
gh repo create search-job --private --source . --push
```

## Первый запуск

1. Положи своё резюме (PDF/DOCX) в `profile/`.
2. Запусти Claude Code с браузером:
   ```powershell
   claude --chrome
   ```
   Чтобы не писать флаг каждый раз: внутри сессии `/chrome` → «Enabled by default».
3. В сессии: `/setup-profile`. Агент заполнит профиль и базовые CV, соберёт PDF
   и задаст вопросы по оставшимся `TODO` (зарплата, срок выхода, английский, оформление).
4. Сам залогинься в Chrome на площадках: LinkedIn, hh.ru, Хабр Карьера, Djinni,
   Wellfound, Hirify, HireHi. Агент не вводит пароли.
5. Прочитай и при необходимости поправь `profile/application-rules.md`:
   фильтры, оценку соответствия, красные флаги.

## Каждый день

```
/hunt
```

Агент разберёт входящие, найдёт новые вакансии, подготовит топ-5 откликов
(форма заполнена до кнопки «Отправить»), обновит трекер и спросит, что отправляем.
Отвечаешь номерами — отправляет только их.

Отдельные команды:

| Команда | Что делает |
|---|---|
| `/find-jobs [площадка]` | поиск и фильтрация, запись в трекер |
| `/prepare-application [id]` | CV + сопроводительное + заполнение формы, ждёт «да» |
| `/tailor-cv <id>` | только CV под вакансию → PDF |
| `/inbox` | входящие письма/сообщения → черновики ответов, статусы |
| `/sync-sheets` | CSV → Google-таблица (`pull` — обратно) |

Трекер вручную:

```powershell
node tracker/tracker.mjs list --status ready_for_review
node tracker/tracker.mjs stats
node tracker/tracker.mjs blacklist --company "Название" --reason "групповые собеседования"
```

## Подключения (по желанию)

### Google Sheets
См. `tracker/google-sheets.md`: загрузить шаблон `tracker/AI-job-search-template.xlsx`
в Google Drive и подключить Google Sheets MCP.

### Почта
По умолчанию агент читает Gmail через Chrome, никаких настроек не нужно.
Если хочешь MCP, подойдёт любой Gmail/IMAP MCP-сервер (`claude mcp add ...`).

### Telegram
Чтобы агент читал сообщения рекрутеров и AI-ботов в Telegram:
1. Получи `api_id` и `api_hash` на https://my.telegram.org.
2. Скачай `mcp-telegram.exe` из релизов https://github.com/Prgebish/mcp-telegram.
3. Скопируй `config/telegram.example.yaml` в `config/telegram/config.yaml`
   и перечисли чаты рекрутеров (права `read` + `draft`).
4. Авторизуйся один раз:
   ```powershell
   $env:TG_APP_ID = "12345"; $env:TG_API_HASH = "..."
   .\mcp-telegram.exe auth --config config\telegram\config.yaml
   ```
5. Подключи сервер к Claude Code (в JSON-форме с `env`, см. README проекта).

Права `draft` достаточно для нашего режима: агент сохраняет черновик в чате, а отправляешь ты.
Это сторонний инструмент, который работает от имени твоего аккаунта, так что выдавай
доступ только к нужным чатам.

## Риски и правила

- LinkedIn и hh.ru запрещают автоматизацию в пользовательских соглашениях. Агент
  работает в твоём браузере в небольшом темпе, но риск ограничения аккаунта остаётся.
- CV адаптируется только в рамках `master-profile.md`: агенту запрещено выдумывать опыт.
- Обязательный вопрос без контекста → агент пропускает и спрашивает тебя.
- Ничего не уходит работодателю без твоего «да» на конкретный отклик или сообщение.
