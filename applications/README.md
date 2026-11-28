# applications/

Папки сгруппированы по датам: `applications/<YYYY-MM-DD>/<id>/`, где `<id>` выдаёт `node tracker/tracker.mjs add` (его префикс `YYYYMMDD` = папка даты).

| Файл | Что внутри |
|---|---|
| `vacancy.md` | ссылка, текст вакансии, разбор «требование → мой опыт», покрытие ключевых слов |
| `cv.json` → `Grisha_Barseghyan_CV.pdf` | CV под вакансию (`node cv/generate.mjs applications/<YYYY-MM-DD>/<id>/cv.json`) |
| `cover-letter.md` | сопроводительное |
| `answers.md` | вопросы формы и ответы; пропущенные вопросы с пометкой «нужен твой ответ» |
| `messages.md` | черновики сообщений рекрутерам и история переписки |
