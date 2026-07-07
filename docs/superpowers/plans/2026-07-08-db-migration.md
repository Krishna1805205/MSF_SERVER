# DB Layer Migration: MySQL → PostgreSQL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the broken MySQL layer with a clean PostgreSQL DB layer using `pg` + `dotenv`, matching the schema and query design in the spec.

**Architecture:** A single `db.js` exports a shared `pg.Pool` instance configured via `.env`. `queries.js` imports the pool and exports one async function per DB operation. No UUID generation in Node — the DB handles it via `gen_random_uuid()`.

**Tech Stack:** Node.js (CommonJS), `pg` (node-postgres), `dotenv`, PostgreSQL 192.168.139.207:5432/msfdb

## Global Constraints

- CommonJS (`require`/`module.exports`) — `package.json` has `"type": "commonjs"`
- All query functions are `async` — no callbacks
- Parameterized queries only — no string interpolation in SQL
- `.env` must be gitignored — never committed
- `uuid` package is no longer needed — DB generates IDs

---

### Task 1: Dependencies, .env, and .gitignore

**Files:**
- Modify: `package.json`
- Create: `.env`
- Create: `.env.example`
- Modify: `.gitignore` (create if missing)

**Interfaces:**
- Produces: `process.env.DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` available to all modules

- [ ] **Step 1: Uninstall mysql2 and uuid, install pg and dotenv**

```bash
npm uninstall mysql2 uuid
npm install pg dotenv
```

Expected output: `package.json` updated, `node_modules` reflects the new packages.

- [ ] **Step 2: Create `.env`**

Create file `.env` with the actual DB password filled in:

```
DB_HOST=192.168.139.207
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=<fill-in-actual-password>
DB_NAME=msfdb
```

- [ ] **Step 3: Create `.env.example`**

Create file `.env.example`:

```
DB_HOST=
DB_PORT=5432
DB_USER=
DB_PASSWORD=
DB_NAME=
```

- [ ] **Step 4: Ensure `.env` is gitignored**

Create or append to `.gitignore`:

```
.env
node_modules/
```

- [ ] **Step 5: Verify package.json**

`package.json` dependencies should look like this (versions may differ):

```json
{
  "dependencies": {
    "axios": "^1.18.1",
    "cors": "^2.8.6",
    "dotenv": "^16.x.x",
    "express": "^5.2.1",
    "pg": "^8.x.x",
    "ping": "^1.0.0"
  }
}
```

`mysql2` and `uuid` must not appear.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json .env.example .gitignore
git commit -m "chore: swap mysql2/uuid for pg/dotenv, add .env template"
```

---

### Task 2: Rewrite `migration.sql`

**Files:**
- Modify: `migration.sql`

**Interfaces:**
- Produces: tables `department`, `inventory`, `address_store` with UUID PKs and proper types

- [ ] **Step 1: Overwrite `migration.sql` with clean PostgreSQL DDL**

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

- [ ] **Step 2: Run migration against the database**

```bash
psql -h 192.168.139.207 -p 5432 -U postgres -d msfdb -f migration.sql
```

Expected output:
```
CREATE EXTENSION
CREATE TABLE
CREATE TABLE
CREATE TABLE
```

If tables already exist from a previous run, drop them first:
```bash
psql -h 192.168.139.207 -p 5432 -U postgres -d msfdb -c "DROP TABLE IF EXISTS address_store, inventory, department CASCADE;"
```

- [ ] **Step 3: Verify tables exist**

```bash
psql -h 192.168.139.207 -p 5432 -U postgres -d msfdb -c "\dt"
```

Expected output — three tables listed: `address_store`, `department`, `inventory`.

- [ ] **Step 4: Commit**

```bash
git add migration.sql
git commit -m "db: rewrite migration.sql for PostgreSQL with proper types"
```

---

### Task 3: Create `db.js`

**Files:**
- Create: `db.js`

**Interfaces:**
- Produces: `pool` — a `pg.Pool` instance exported as `module.exports`
- Consumed by: `queries.js` via `const pool = require('./db')`

- [ ] **Step 1: Create `db.js`**

```js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

module.exports = pool;
```

- [ ] **Step 2: Smoke-test the connection**

Create a temporary file `test-connection.js`:

```js
const pool = require('./db');

pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Connection failed:', err.message);
        process.exit(1);
    }
    console.log('Connected! Server time:', res.rows[0].now);
    pool.end();
});
```

Run it:

```bash
node test-connection.js
```

Expected output:
```
Connected! Server time: 2026-07-08T...
```

If it fails with `ECONNREFUSED`: check that `DB_HOST` and `DB_PORT` in `.env` are correct.  
If it fails with `password authentication failed`: check `DB_PASSWORD` in `.env`.

- [ ] **Step 3: Delete the temporary test file**

```bash
rm test-connection.js
```

- [ ] **Step 4: Commit**

```bash
git add db.js
git commit -m "db: add pg connection pool (db.js)"
```

---

### Task 4: Rewrite `queries.js`

**Files:**
- Modify: `queries.js`

**Interfaces:**
- Consumes: `pool` from `require('./db')`
- Produces:
  - `insertDepartment(name: string): Promise<Row>` — Row has `{ id, name, created_at }`
  - `insertInventory(name: string, department_id: string): Promise<Row>` — Row has `{ id, name, department_id, created_at }`
  - `insertAddress(enc_address: string, inventory_id: string): Promise<Row>` — Row has `{ id, enc_address, inventory_id, created_at }`
  - `getDepartmentById(id: string): Promise<Row|undefined>`
  - `getInventoryById(id: string): Promise<Row|undefined>`
  - `getAddressById(id: string): Promise<Row|undefined>`

- [ ] **Step 1: Overwrite `queries.js` with async pg functions**

```js
const pool = require('./db');

async function insertDepartment(name) {
    const sql = `INSERT INTO department(name) VALUES($1) RETURNING *`;
    const { rows } = await pool.query(sql, [name]);
    return rows[0];
}

async function insertInventory(name, department_id) {
    const sql = `INSERT INTO inventory(name, department_id) VALUES($1, $2) RETURNING *`;
    const { rows } = await pool.query(sql, [name, department_id]);
    return rows[0];
}

async function insertAddress(enc_address, inventory_id) {
    const sql = `INSERT INTO address_store(enc_address, inventory_id) VALUES($1, $2) RETURNING *`;
    const { rows } = await pool.query(sql, [enc_address, inventory_id]);
    return rows[0];
}

async function getDepartmentById(id) {
    const sql = `SELECT * FROM department WHERE id = $1`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

async function getInventoryById(id) {
    const sql = `SELECT * FROM inventory WHERE id = $1`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

async function getAddressById(id) {
    const sql = `SELECT * FROM address_store WHERE id = $1`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0];
}

module.exports = {
    insertDepartment,
    insertInventory,
    insertAddress,
    getDepartmentById,
    getInventoryById,
    getAddressById,
};
```

- [ ] **Step 2: Run an integration smoke test**

Create a temporary file `test-queries.js`:

```js
const {
    insertDepartment,
    insertInventory,
    insertAddress,
    getDepartmentById,
    getInventoryById,
    getAddressById,
} = require('./queries');
const pool = require('./db');

async function run() {
    // Insert department
    const dept = await insertDepartment('ITC');
    console.assert(dept.name === 'ITC', 'department name mismatch');
    console.log('insertDepartment OK:', dept.id);

    // Fetch it back
    const fetchedDept = await getDepartmentById(dept.id);
    console.assert(fetchedDept.id === dept.id, 'getDepartmentById mismatch');
    console.log('getDepartmentById OK');

    // Insert inventory
    const inv = await insertInventory('Laptop', dept.id);
    console.assert(inv.name === 'Laptop', 'inventory name mismatch');
    console.log('insertInventory OK:', inv.id);

    // Fetch it back
    const fetchedInv = await getInventoryById(inv.id);
    console.assert(fetchedInv.id === inv.id, 'getInventoryById mismatch');
    console.log('getInventoryById OK');

    // Insert address
    const addr = await insertAddress('192.168.1.10', inv.id);
    console.assert(addr.enc_address === '192.168.1.10', 'address mismatch');
    console.log('insertAddress OK:', addr.id);

    // Fetch it back
    const fetchedAddr = await getAddressById(addr.id);
    console.assert(fetchedAddr.id === addr.id, 'getAddressById mismatch');
    console.log('getAddressById OK');

    // Clean up test data
    await pool.query('DELETE FROM address_store WHERE id = $1', [addr.id]);
    await pool.query('DELETE FROM inventory WHERE id = $1', [inv.id]);
    await pool.query('DELETE FROM department WHERE id = $1', [dept.id]);
    console.log('Cleanup OK');

    await pool.end();
    console.log('\nAll tests passed.');
}

run().catch(err => {
    console.error('Test failed:', err.message);
    process.exit(1);
});
```

Run it:

```bash
node test-queries.js
```

Expected output:
```
insertDepartment OK: <uuid>
getDepartmentById OK
insertInventory OK: <uuid>
getInventoryById OK
insertAddress OK: <uuid>
getAddressById OK
Cleanup OK

All tests passed.
```

- [ ] **Step 3: Delete the temporary test file**

```bash
rm test-queries.js
```

- [ ] **Step 4: Commit**

```bash
git add queries.js
git commit -m "db: rewrite queries.js for PostgreSQL with async/await"
```
