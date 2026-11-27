---
name: sync-sheets
description: Синхронизировать CSV-трекер (tracker/*.csv) с Google-таблицей «AI job search» через Google Sheets MCP. Источник правды — CSV.
---

# Синхронизация с Google Sheets

Требуется подключённый Google Sheets MCP (см. `tracker/google-sheets.md`).
Если его нет в списке инструментов, скажи мне и остановись.

1. ID таблицы возьми из `tracker/sheets-config.json` (`spreadsheetId`).
   Если там пусто — попроси ссылку на таблицу и сохрани ID.
2. Соответствие листов:
   | CSV | Лист |
   |---|---|
   | `tracker/full-time.csv` | `Full-time` |
   | `tracker/remote.csv` | `Remote Dev` |
   | `tracker/history.csv` | `History & Notes` |
   | `tracker/blacklist.csv` | `Black list` |
   | `full-time.csv` + `remote.csv` | `All found` (сводка всех найденных вакансий) |
3. Направление по умолчанию **CSV → Sheets**: для каждого листа перезапиши диапазон
   `A1:<последняя колонка><число строк>` (у вакансий 15 колонок, A–O) содержимым CSV (заголовок + строки),
   лишние строки ниже очисти.
   Лист `All found`: колонки `date_posted, date_found, company, role, source, url, format, salary,
   stack_match, status, sheet, notes`, все вакансии из обоих CSV, сортировка по `stack_match` по убыванию.
   Если листа нет, создай его (`addSheet`). Только CSV → Sheets, в CSV он не возвращается.
4. Обратное направление (**Sheets → CSV**) — только по моей команде
   "/sync-sheets pull": прочитай листы, покажи diff с CSV, после подтверждения обнови CSV
   через `tracker.mjs` (или перезапиши файл, сохранив заголовок и порядок колонок).
   Блэклист, дописанный вручную в таблице, подтягивай всегда, без подтверждения.
5. Отчёт: сколько строк в каждом листе, что изменилось.
