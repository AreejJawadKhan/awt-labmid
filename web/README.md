# CUI Lab Booking: Next.js frontend (CSC337 lab final, Variant 0)

A = lab equipment, B = loan, 409 = "Not enough units left". The API is the Express app in `../server` (routes under `/api/v1`).

## Run locally
```bash
# 1. API
cd server && cp .env.example .env && npm install
npm run db:init && npm run seed      # drops and recreates the tables
npm run dev                          # http://localhost:4000

# 2. Web (second terminal)
cd web && cp .env.example .env.local # set NEXTAUTH_SECRET
npm install && npm run dev           # http://localhost:3000
```
Test users: `student1 / pass1234`, `staff1 / pass1234`.

## Tests
```bash
npm test                             # 2 component tests
npm run build && npm run test:e2e    # Playwright; API must be running
```
First time: `npx playwright install chromium` (or `PW_CHANNEL=chrome` to use an installed Chrome).

## Logs for evidence/logs.txt
With the API running and the web app started by `npm run build && npm start | tee evidence/server.log`:
```bash
curl -i -H "x-correlation-id: exam-<regno>" http://localhost:3000/api/health
grep "exam-<regno>" evidence/server.log > evidence/logs.txt
```

## Deploy (two Vercel projects from this repository, plus a Postgres database)
1. Create a free Postgres database (for example Neon, from the Vercel Storage tab) and copy its connection string.
2. Create the tables once, from your computer:
   `cd server`, then use the direct (not pooled) connection string to run `DATABASE_URL="<connection string>" npm run db:init` and `DATABASE_URL="<connection string>" npm run seed`.
   Then remove the other seeded accounts, whose passwords are public, in the database's SQL editor:
   `DELETE FROM users WHERE email NOT IN ('student1@cui.edu.pk','staff1@cui.edu.pk');`
3. API project (use the **pooled** connection string here): import the repo, **Root Directory** `server`, variables `DATABASE_URL` and `JWT_SECRET`. Check `https://<api>.vercel.app/health`.
4. Web project: import the repo again, **Root Directory** `web`, variables `API_BASE_URL=https://<api>.vercel.app` and `NEXTAUTH_SECRET`.
5. Check `https://<web>.vercel.app/api/health` returns 200. Redeploy the web project after changing a variable.

Redis is optional on Vercel (the API falls back to Postgres). Socket.IO live updates run only on the local long-running server.
