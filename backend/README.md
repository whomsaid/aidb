# NoteMind AI — Backend

Production-ready REST API for NoteMind AI: notes, tasks, and OpenAI-powered summarization/task-extraction,
built with Node.js, Express, and MySQL (no ORM — raw parameterized SQL via `mysql2`).

## Stack
Express · MySQL2 · JWT (access + rotating refresh tokens) · bcrypt · Multer · Socket.IO · OpenAI SDK · Winston · Jest/Supertest

## Architecture
`Route → Controller → Service → Repository → MySQL`. See `/mnt/user-data/outputs/phase1-architecture.md`
(or the copy you were sent earlier) for the full design rationale, ER diagram, and API spec.

## 1. Local Setup

```bash
cd backend
npm install
cp .env.example .env      # then fill in real values (DB creds, JWT secrets, OPENAI_API_KEY)
```

### Run MySQL locally
Any local MySQL 8+ works. Quickest option with Docker:
```bash
docker run --name notemind-mysql -e MYSQL_ROOT_PASSWORD=rootpass \
  -e MYSQL_DATABASE=notemind_ai -e MYSQL_USER=notemind_user -e MYSQL_PASSWORD=change_me \
  -p 3306:3306 -d mysql:8
```
Make sure `.env` DB_* values match.

### Run migrations + seed data
```bash
npm run migrate   # runs every .sql file in database/migrations, in order (includes chat tables)
npm run seed       # inserts a demo user + admin + one note/task
```
Seed credentials: `demo@notemind.ai` / `Password123!` and `admin@notemind.ai` / `Password123!`.

### Start the server
```bash
npm run dev     # nodemon, auto-restart
# or
npm start       # production mode
```
Server listens on `http://localhost:5000` (or `PORT` from `.env`). Health check: `GET /api/v1/health`.

## 2. Running Tests
```bash
npm test              # all tests
npm run test:unit     # service-layer unit tests (mocked repositories)
npm run test:integration  # supertest against the Express app (mocked DB pool)
```

## 3. API Overview
Base path: `/api/v1`. Full endpoint list in the Phase 1 doc's API Specification section. Highlights:

- `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`
- `POST /auth/forgot-password`, `/auth/reset-password` (OTP-based)
- `GET/PATCH /users/me`, `POST /users/me/fcm-token`
- `GET/POST /notes`, `GET/PUT/DELETE /notes/:id`, `POST /notes/:id/attachments`
- `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/:id`
- `POST /ai/notes/:id/summarize`, `POST /ai/notes/:id/extract-tasks`, `POST /ai/ask`, `GET /ai/jobs/:id`
- **General chat assistant** (independent of notes, streamed, with saved history):
  - `POST /chat/conversations` — start a new conversation (optional `title`)
  - `GET /chat/conversations` — paginated list, most recently active first
  - `GET /chat/conversations/:id` — conversation + full message history
  - `DELETE /chat/conversations/:id` — delete a conversation
  - `POST /chat/conversations/:id/messages` — send a message; response is `text/event-stream`,
    streaming `data: {"delta":"..."}\n\n` chunks token-by-token, ending with `data: {"done":true}\n\n`
- `GET /admin/users`, `GET /admin/reports/ai-usage` (admin role only)

All responses use the envelope `{ success, data, meta? }` or `{ success: false, error: { code, message } }`.

### Realtime AI job updates
Connect a Socket.IO client with `auth: { token: <access_token> }`. The server joins each socket to a
private `user:<id>` room and emits `ai_job_update` events (`{ jobId, status, result }`) when a
summarize/extract-tasks/ask job completes — the app can use this instead of polling `GET /ai/jobs/:id`.

## 4. Building for Production & Deployment (VPS + PM2 + Nginx)

### Build/prepare
```bash
npm ci --omit=dev
```
(No transpile step — this is plain Node.js.)

### Environment variables
Copy `.env.example` to `.env` on the server and set production values — especially strong,
unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`, real DB credentials, and the real `OPENAI_API_KEY`.
Set `NODE_ENV=production`.

### Run with PM2
```bash
npm install -g pm2
pm2 start server.js --name notemind-api
pm2 save
pm2 startup   # follow the printed instructions to enable boot-start
```
Useful commands: `pm2 logs notemind-api`, `pm2 restart notemind-api`, `pm2 monit`.

### Nginx as a reverse proxy
```
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;   # needed for Socket.IO
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Then add HTTPS with Certbot: `certbot --nginx -d api.yourdomain.com`.

### MySQL in production
Use a managed MySQL instance or a hardened self-hosted one; restrict inbound access to the app
server's IP only, and use a dedicated `notemind_user` (not root) with privileges limited to the
`notemind_ai` database.

## 5. Security Checklist
- [ ] Strong, unique JWT secrets (32+ random bytes) in production `.env`
- [ ] `NODE_ENV=production` set (disables verbose error messages, enables secure cookies)
- [ ] `CLIENT_ORIGINS` restricted to your real app/web origins
- [ ] MySQL user has least-privilege grants (no `DROP`/`GRANT` in production)
- [ ] `uploads/` served as static files only — never executed
- [ ] Rate limits tuned for your expected traffic (`AUTH_RATE_LIMIT_*`, `AI_RATE_LIMIT_*`)
- [ ] OpenAI usage monitored via `/admin/reports/ai-usage`

## Folder Structure
```
backend/
├── config/        db.js, env.js, cors.js, multer.js
├── controllers/    HTTP layer only — no SQL, no business rules
├── services/        business logic, incl. ai.service.js (the only file that calls OpenAI)
├── repositories/     all SQL lives here
├── models/            JSDoc row-shape reference (no ORM)
├── middleware/         auth, RBAC, error handling, rate limiting, validation
├── validators/          express-validator schemas
├── routes/               route wiring
├── database/
│   ├── migrations/       001_init.sql — full schema
│   └── seeders/            seed.js — demo data
├── uploads/                Multer destination (gitignored contents)
├── logs/                     Winston log files (gitignored contents)
├── tests/
│   ├── unit/                  service-layer tests, repositories mocked
│   └── integration/             supertest against the Express app
├── app.js                        Express app (no listen())
└── server.js                      HTTP server + Socket.IO + boot sequence
```
