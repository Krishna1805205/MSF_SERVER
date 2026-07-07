# DB Layer Migration: MySQL → PostgreSQL

**Date:** 2026-07-08  
**Scope:** DB layer only — connection, schema, query module. No changes to `server.js` or frontend.

---

## Goal

Replace the broken MySQL layer (`mysql2`, hardcoded credentials, duplicate functions, wrong column types) with a clean PostgreSQL DB layer using `pg` + `dotenv`.

---

## Dependencies

| Action | Package |
|---|---|
| Remove | `mysql2` |
| Add | `pg`, `dotenv` |

---

## File Changes

```
MSF_SERVER/
├── .env                  ← new: DB credentials (gitignored)
├── .env.example          ← new: placeholder template
├── db.js                 ← new: pg Pool, exported singleton
├── queries.js            ← rewritten: async query functions using pool
├── migration.sql         ← rewritten: clean PostgreSQL DDL
└── package.json          ← updated dependencies
```

`server.js`, `index.html`, `script.js`, `style.css` — untouched.

---

## Schema (`migration.sql`)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE department (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    department_id   UUID NOT NULL REFERENCES department(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE address_store (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enc_address     TEXT NOT NULL,
    inventory_id    UUID NOT NULL REFERENCES inventory(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Fixes from MySQL version:**
- `UUID` type for all PKs and FKs (was `varchar(20)` — too short for a UUID)
- `gen_random_uuid()` generates IDs server-side via `pgcrypto` — no UUID generation needed in Node
- `TEXT` for `enc_address` — no arbitrary length cap
- `TIMESTAMPTZ` (timezone-aware) instead of `TIMESTAMP`
- `NOT NULL` on all required fields
- Removed trailing comma syntax error
- Removed duplicate `insertAddress` function

---

## `db.js` — Connection Pool

```js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

module.exports = pool;
```

Exports a single shared `Pool` instance. All query functions import this pool.

---

## `queries.js` — Query Functions

All functions are `async`, use parameterized queries (`$1`, `$2`, ...), and return the result rows. Errors propagate to the caller.

| Function | Signature | Returns |
|---|---|---|
| `insertDepartment` | `(name)` | inserted row |
| `insertInventory` | `(name, department_id)` | inserted row |
| `insertAddress` | `(enc_address, inventory_id)` | inserted row |
| `getDepartmentById` | `(id)` | single row or `undefined` |
| `getInventoryById` | `(id)` | single row or `undefined` |
| `getAddressById` | `(id)` | single row or `undefined` |

All `INSERT` statements use `RETURNING *` so callers get the created record (including the server-generated UUID and timestamp) without a second query.

---

## `.env` / `.env.example`

`.env` (gitignored):
```
DB_HOST=192.168.139.207
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=<password>
DB_NAME=msfdb
```

`.env.example` (committed):
```
DB_HOST=
DB_PORT=5432
DB_USER=
DB_PASSWORD=
DB_NAME=
```

---

## Out of Scope (this phase)

- Wiring DB queries into `server.js` API routes
- Populating the DB with seed data
- Updating frontend dropdowns to fetch from DB
- Authentication / connection pooling tuning
