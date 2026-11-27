---
name: hunt
description: Полный цикл поиска работы за один заход — входящие, новые вакансии, подготовка лучших откликов, синхронизация таблицы и отчёт. Запускать раз в день.
---

# Ежедневный заход

1. `/inbox` — сначала ответы работодателей: они важнее новых откликов.
2. `/find-jobs` — по всем площадкам из `config/sources.md`.
3. `node tracker/tracker.mjs list --status new --min-match 70` → `/prepare-application`
   для топ-5 (самый высокий match, самые свежие).
4. Вакансии в статусе `applied` старше 7 дней без ответа → черновик короткого follow-up,
   если есть контакт; старше 21 дня → статус `ghosted`.
5. `/sync-sheets`, если Google Sheets MCP подключён.
6. `node tracker/tracker.mjs stats`.
7. Итоговый отчёт (формат — в AGENTS.md) и вопрос, что отправляем.
8. `git add -A && git commit -m "hunt: <дата>"`.
