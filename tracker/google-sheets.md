# Трекер в Google Sheets

CSV в `tracker/` — основная версия: работает без подключений, история в git.
Google-таблица — зеркало, которое удобно смотреть с телефона и править руками.

## 1. Создать таблицу

1. Открой Google Drive → «Создать» → «Загрузить файл» → `tracker/AI-job-search-template.xlsx`.
2. Открой файл → «Файл» → «Сохранить как Google Таблицы».
3. Удали серые строки-примеры на листах (или оставь — первая синхронизация их перезапишет).
4. Скопируй ID таблицы из адреса (`docs.google.com/spreadsheets/d/<ID>/edit`) в
   `tracker/sheets-config.json`.

Листы должны называться точно так: `Full-time`, `Remote Dev`, `History & Notes`, `Black list`.

## 2. Подключить Google Sheets MCP к Claude Code

Подойдёт любой Google Sheets MCP-сервер. Самый простой вариант: вход через Google, без Cloud Console.

```bash
claude mcp add --scope user google-sheets -- npx -y @sheetsmcp/server
```

При первом обращении откроется страница входа в Google. Проверить подключение:
`claude mcp list` или `/mcp` внутри сессии.

Альтернативы, если этот не подойдёт:
- `claude mcp add mcp-gsheets -- npx mcp-gsheets@latest` (через сервисный аккаунт Google Cloud);
- Composio / другие хостинговые коннекторы.

Это сторонние open-source пакеты, а не продукты Google или Anthropic. Перед установкой
посмотри их репозиторий и выдай доступ только к нужному аккаунту.

## 3. Синхронизация

В сессии Claude Code:
- `/sync-sheets` — выгрузить CSV в таблицу (по умолчанию);
- `/sync-sheets pull` — подтянуть ручные правки из таблицы в CSV (с показом diff).

`/hunt` вызывает синхронизацию автоматически в конце захода, если MCP подключён.
