# AGENTS.md — правила работы ассистента с проектом ai-taskflow

## Что это за проект

Локальная ИИ-платформа ai-taskflow: чат с локальной моделью (Ollama),
нейро-задачник и инструменты для работы с документами. Всё работает
локально, без облачных сервисов.

Актуальное ТЗ: `docs/TZ.md` — оно единственное действующее,
объединяет прежние версии (ТЗ 1, ТЗ 2, ТЗ 1.0, ТЗ_платформа v6.2).

## Состояние проекта

Актуальный статус и история решений — в `docs/PROJECT_STATE.md`.
Текущий план работ — в `docs/CHECKLIST.md`.

Ключевые решения:
- D-004: бэкенд MVP — API-роуты Next.js (FastAPI подключается на этапе 4).
- D-005: БД — SQLite + Prisma (PostgreSQL — при росте проекта).

## О пользователе

- Андрей, новичок в разработке. Объясняй пошагово, без пропусков,
  простым языком, по одному действию за раз.
- У Андрея два компьютера: домашний Mac (основная разработка,
  запуск проекта) и рабочий Windows (только чтение, мелкие правки
  и коммиты — ничего не устанавливать и не засорять).

## Правила работы с репозиторием

- Перед любой работой: `git pull`.
- Коммиты — на английском с префиксом: `docs:`, `feat:`, `fix:`.
- Изменения в трёх файлах держим актуальными: если решение принято
  или сделан шаг — обновлять `docs/PROJECT_STATE.md` и `docs/CHECKLIST.md`.
- Новые важные решения нумеровать: D-001, D-002, ... (следующий номер
  смотреть в `docs/PROJECT_STATE.md`).

## Технический стек (кратко)

| Слой | Выбор |
|---|---|
| Фронтенд | Next.js 15 (App Router) + React + Tailwind |
| Бэкенд MVP | API-роуты Next.js (`src/app/api`) |
| БД | SQLite + Prisma ORM |
| Локальная модель | Ollama |
| Python-инструменты (этап 4) | FastAPI: PyMuPDF, python-docx, openpyxl, OCR (tesseract), RAG-эмбеддинги (bge-m3) |

## Чего не делать

- Не поднимать сервер и не ставить зависимости на рабочем компьютере.
- Не менять стек без записи нового решения в PROJECT_STATE.md.
- Не хранить секреты и ключи в репозитории.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
