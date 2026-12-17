# Strojmebelboed — платформа индивидуальной мебели (этап 1)

Клиентский сайт Strojmebelboed (NL / EN / ES / RU) с параметрическим 3D-конструктором и ИИ-помощником.

## Запуск

```bash
npm install
npm run dev        # http://localhost:3000 → /nl
```

### ИИ (Claude API)

ИИ-функции работают через Claude (`claude-opus-5-5`). Нужен ключ в `.env.local`:

```
ANTHROPIC_API_KEY=...
```

Без ключа сайт работает: генерация по тексту переключается на встроенный быстрый разбор, а фото и чат показывают «ИИ не подключён».

## Что есть

| Раздел | Путь | Что делает |
|---|---|---|
| Главная | `/[lang]` | Три сценария покупки, ценности, процесс |
| Конструктор | `/[lang]/configurator` | 3D в реальном времени, размеры, секции, наполнение, двери, ручки, декоры, цоколь, LED |
| | | Технологические проверки, расчёт цены (материалы → монтаж → НДС), спецификация деталей и фурнитуры |
| | | Сохранение проектов, экспорт JSON, передача дизайнеру |
| ИИ-помощник | в конструкторе | Проект по описанию, проект по фото или плану, чат-консультант |
| Коллекции | `/[lang]/collections` | Дизайнерские модели → адаптация в конструкторе |
| Дизайн-студия | `/[lang]/studio` | Бриф дизайнеру: помещение, бюджет, пожелания, файлы |
| Мои проекты | `/[lang]/account` | Сохранённые проекты (пока в браузере) |

## Ключевые файлы

- `src/lib/configurator/engine.ts`: геометрия, ограничения, детали, фурнитура, цена
- `src/lib/configurator/catalog.ts`: декоры, фурнитура и коэффициенты цены (демо; позже из каталога VIYAR)
- `src/lib/ai.ts`, `src/app/api/ai/*`: ИИ-генерация (structured output) и чат (streaming)
- `src/i18n/dict.ts`: все тексты на 4 языках
- `src/app/api/leads`: заявки (демо: `data/leads.jsonl`; позже CRM)

## Следующие этапы (по ТЗ)

Личный кабинет с авторизацией и БД, админ-панель коэффициентов, кабинеты дизайнера и технолога, интеграция с VIYAR (после получения их API-документации), CRM/ERP, оплата, бухгалтерия, хранение файлов.

## Каталог VIYAR

Каталог материалов и фурнитуры берётся с viyar.ua (с разрешения поставщика) скриптом-импортёром:

```bash
node scripts/import-viyar.mjs                 # полный импорт ≈50 000 товаров, идёт больше суток; можно прерывать и запускать снова — продолжит с места
node scripts/import-viyar.mjs --limit 40 --every 1200 --out data/viyar/sample.jsonl   # пробная выборка
```

Результат — `data/viyar/products.jsonl` (не в git). Сайт перечитывает файл не чаще раза в минуту, поэтому новые товары появляются во время импорта. Пока файла нет, показывается демо-каталог.

Цены VIYAR в гривнах с украинским НДС 20 %. На сайте: `грн / 1,2 / курс × наценка × 1,21` (НДС NL). Курс и наценка — в `.env.local`:

```
UAH_PER_EUR=48
CATALOG_MARKUP=1.0
```

Фото показываются по ссылкам с viyar.ua; `--images` скачивает их в `public/viyar/`.

## Accounts and database

- **Database:** SQLite through libSQL (`@libsql/client`). Locally one file at `data/app.db` (set `DATABASE_FILE` to move it). On a host, a [Turso](https://turso.tech) database: set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (the Turso integration in the Vercel Marketplace adds both). Tables: `users`, `sessions`, `projects`, `requests`, `password_resets`, `email_log`. Migrations run once per server start, in one write transaction (`src/lib/server/db.ts`); the version is kept in `schema_version`. All SQL is in `src/lib/server/`.
- **Vercel without Turso:** the database falls back to `/tmp/app.db`, which every instance has its own copy of and which is wiped when it stops. Fine for a demo, not for real accounts.
- **First admin on the hosted database:** register on the site, then `vercel env pull .env.production.local` and `node --env-file=.env.production.local scripts/make-admin.mjs you@example.com`.
- **Sign-in:** email and password (`/[lang]/register`, `/[lang]/login`). Passwords are hashed with scrypt; the session is a random token in an httpOnly cookie, and only its SHA-256 is stored. Login and registration are rate-limited per IP and email.
- **Roles:** `client`, `designer`, `technologist`, `admin`. Staff (everyone except clients) see `/[lang]/staff`: all requests, filters, take a request, change its status, open the client's project. Admins also manage roles at `/[lang]/staff/users`.
- **First administrator:** register on the site, then run
  ```bash
  node scripts/make-admin.mjs you@example.com
  ```
- **Client account** (`/[lang]/account`): projects saved from the configurator, projects still in the browser (one click moves them into the account), and every request and order with its status.
- Requests from before the database (`data/leads.jsonl`) are imported once on first start; the file is renamed to `leads.imported.jsonl`.
- Back up by copying `data/app.db` (with the server stopped, or with `sqlite3 data/app.db ".backup backup.db"`).

## Email and password reset

- **Password reset:** "Forgot password?" on the sign-in page → `/[lang]/forgot` → email with a link to `/[lang]/reset`. The link works for one hour and once; using it signs the account out on every other device. The form answers the same whether or not the email has an account.
- **Emails sent:** password reset; "we received your request" to the client; "new request" to staff (`NOTIFY_EMAIL`, or every admin); a note to the client when staff move a request to *in progress*, *waiting for you*, *done* or *cancelled*. Language: the client's account language for resets, the page the request was sent from for requests.
- **Sending:** set `SMTP_URL` (see `.env.example`). Without it, every email is saved to `data/outbox/` as an HTML file. Every attempt is recorded in the `email_log` table.
- **Production:** links in emails use `SITE_URL`, or on Vercel the project's production address (`VERCEL_PROJECT_PRODUCTION_URL`, set by Vercel). They are never built from the request's Host header.
