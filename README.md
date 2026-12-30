# CUI Campus Resource Booking Service — Variant 0

| | |
|---|---|
| Catalogue resource (A) | **Lab equipment** (`total_qty`, `available_qty`) |
| Booking resource (B) | **Loan** (`quantity`, `due_date`, `status`) |
| 409 rule | **Not enough units left** (`INSUFFICIENT_UNITS`) |
| Live events | `availability:changed` (everyone), `loan:changed` (owner + staff) |

Stack: Node/Express, PostgreSQL, Redis (ioredis), Socket.IO, JWT, bcrypt, zod — React + Vite client.

**Live site:** https://awt-web-gamma.vercel.app · **Health:** https://awt-web-gamma.vercel.app/api/health · **API:** https://awt-api-zeta.vercel.app/health

**Lab final (Next.js frontend):** see [`web/README.md`](web/README.md) and [`web/DECISIONS.md`](web/DECISIONS.md).

## Run it

**With Docker (Postgres + Redis):**
```bash
docker compose up -d postgres redis
```

Then the API locally:
```bash
cd server
cp .env.example .env      # edit DATABASE_URL / JWT_SECRET if needed
npm install
npm run db:init           # creates DB + applies schema.sql (drops existing tables!)
npm run seed
npm run dev               # http://localhost:4000
```

Client:
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

Full stack in Docker: `docker compose up --build` (then `docker compose exec api npm run seed`).

### Seeded accounts
| Role | Email | Password |
|---|---|---|
| admin | admin@cui.edu.pk | admin123 |
| staff | staff@cui.edu.pk | staff123 |
| student | studentA@cui.edu.pk | student123 |
| student | studentB@cui.edu.pk | student123 |

## API

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | always creates a **student** |
| POST | `/auth/login` | public | returns `{ token, user }` |
| GET | `/auth/me` | any | |
| GET | `/equipment` | any | **cached** (`X-Cache: HIT/MISS`) |
| GET | `/equipment/:id` | any | **cached** |
| POST/PATCH/PUT/DELETE | `/equipment[/:id]` | staff, admin | rule 1 |
| GET | `/equipment/:id/loans` | staff, admin | nested URI (rule 3), `?status=` |
| POST | `/loans` | student | `{ equipmentId, quantity, dueDate }` → 201 / **409** |
| GET | `/loans` | any | students: own only; staff: all, `?equipmentId=&status=` |
| GET | `/loans/:id` | any | 404 if a student asks for someone else's |
| PATCH | `/loans/:id/status` | owner (cancel only), staff | `{ status }`, invalid transition → **409** |
| DELETE | `/loans/:id` | owner, staff | alias for cancel |
| GET/POST | `/users`, PATCH `/users/:id/role` | admin | manage staff accounts |

Errors are always `{ error: { code, message, details? } }`.

## How each rule is met

1. **CRUD on A** — `authorize('staff','admin')` on every equipment write; reads only need `authenticate`.
2. **Own B only** — `POST /loans` is student-only; `listLoans` adds `WHERE user_id = $me` for students, `getLoan`/`changeStatus` return 404 for others' loans.
3. **Staff listing** — `GET /loans` (all) and nested `GET /equipment/:id/loans`.
4. **Forward-only** — `TRANSITIONS = { pending:[confirmed,cancelled], confirmed:[completed,cancelled] }`; row locked with `SELECT … FOR UPDATE`; anything else → 409. Units are released in the same transaction on `cancelled`/`completed`.
5. **409 capacity** — single atomic `UPDATE … SET available_qty = available_qty - $1 WHERE id=$2 AND available_qty >= $1`. Zero rows → 409. A `CHECK (available_qty BETWEEN 0 AND total_qty)` backs it up in the DB.
6. **Cache** — cache-aside in `cache.js`. Keys: `eq:item:<id>` and versioned `eq:list:v<N>`. Every equipment-changing write does `DEL eq:item:<id>` + `INCR eq:list:version`. Redis errors are swallowed → falls back to Postgres.
7. **Live** — Socket.IO handshake verifies the JWT (`io.use`). Rooms: `all`, `user:<id>`, `staff`. After `COMMIT`: `io.to('all').emit('availability:changed')` and `io.to('user:'+id).to('staff').emit('loan:changed')`.

## Demo / viva tests

With the server running and seeded:
```bash
cd server && npm run test:all
```
covers: 401 without token, 403 student→staff endpoint, cache MISS→HIT→MISS after a loan, socket privacy (B sees `availability:changed` but not A's `loan:changed`), nested URI, `completed → pending` = 409, and the race (5 parallel loans on 3 units → 3×201, 2×409).

Just the race: `npm run test:race`.

Manual curl examples:
```bash
TOKEN=$(curl -s -X POST localhost:4000/auth/login -H "Content-Type: application/json" -d '{"email":"studentA@cui.edu.pk","password":"student123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
curl -i -X POST localhost:4000/equipment -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"name":"x","totalQty":1}'   # 403
curl -i localhost:4000/equipment                                                     # 401
curl -si localhost:4000/equipment -H "Authorization: Bearer $TOKEN" | grep X-Cache   # MISS then HIT
```

Privacy demo in the browser: open two windows (one normal, one incognito), log in as Student A and Student B. A requests a loan → both see the count drop; only A's "My loans" updates. Staff dashboard updates for every loan.
