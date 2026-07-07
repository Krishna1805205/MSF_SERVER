# Core Business APIs Design

**Date:** 2026-07-08  
**Scope:** Merge address_store into inventory, add 4 business-level APIs in routes/core.js.

---

## Goal

Simplify the data model (one inventory = one address) and expose 4 clean business APIs in `routes/core.js` for the primary use cases: create department, list departments, create inventory with address, list inventories for a department.

---

## Schema Changes

Drop `address_store`. Add `enc_address` directly to `inventory`.

```sql
CREATE TABLE department (
    id          TEXT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL
);

CREATE TABLE inventory (
    id              TEXT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    enc_address     TEXT NOT NULL,
    department_id   TEXT NOT NULL REFERENCES department(id),
    created_at      TIMESTAMPTZ NOT NULL
);
```

---

## File Changes

```
MSF_SERVER/
├── routes/
│   ├── core.js           ← new: 4 business APIs
│   ├── department.js     ← unchanged
│   ├── inventory.js      ← updated: enc_address added to POST/PUT
│   └── address.js        ← deleted
├── queries.js            ← remove 5 address functions, update 2 inventory functions, add 1
└── server.js             ← mount /api/core, remove /api/addresses mount
```

---

## `routes/core.js` — Business APIs

All mounted at `/api/core`. Same response shape as existing routes.

| Method | Path | Input | Action |
|---|---|---|---|
| POST | `/api/core/departments` | body: `{ name, created_at }` | Create department |
| GET | `/api/core/departments` | — | List all departments |
| POST | `/api/core/inventories` | body: `{ name, enc_address, department_id, created_at }` | Create inventory with address |
| GET | `/api/core/inventories` | query: `?department_id=<id>` | List inventories for a department |

**Response shape:**
- Success: `{ success: true, data: <row|array> }`
- Error: `{ success: false, message: "...", code: <status> }`

**Status codes:** POST → 201, GET → 200, missing fields → 400, DB error → 500.

**Required fields:**
- POST `/api/core/departments`: `name`, `created_at`
- POST `/api/core/inventories`: `name`, `enc_address`, `department_id`, `created_at`
- GET `/api/core/inventories`: `department_id` query param required → 400 if missing

---

## `queries.js` Changes

**Remove** (address_store no longer exists):
- `insertAddress(enc_address, inventory_id, created_at)`
- `getAllAddresses()`
- `getAddressById(id)`
- `updateAddress(id, enc_address, inventory_id)`
- `deleteAddress(id)`

**Update signatures** (enc_address now on inventory):
- `insertInventory(name, enc_address, department_id, created_at)` — add `enc_address` as 2nd param
  - SQL: `INSERT INTO inventory(id, name, enc_address, department_id, created_at) VALUES($1,$2,$3,$4,$5) RETURNING *`
- `updateInventory(id, name, enc_address, department_id)` — add `enc_address` as 3rd param
  - SQL: `UPDATE inventory SET name=$2, enc_address=$3, department_id=$4 WHERE id=$1 RETURNING *`

**Add:**
- `getInventoriesByDepartment(department_id)`
  - SQL: `SELECT * FROM inventory WHERE department_id=$1 ORDER BY created_at DESC`

---

## `routes/inventory.js` Changes

- POST body gains `enc_address` (required field)
- PUT body gains `enc_address` (required field)
- Validation updated accordingly

---

## `server.js` Changes

- Add: `const coreRouter = require('./routes/core'); app.use('/api/core', coreRouter);`
- Remove: `const addressRouter = require('./routes/address'); app.use('/api/addresses', addressRouter);`

---

## Out of Scope

- Authentication / authorization
- Pagination
- Frontend changes
- Updating the existing department/inventory raw CRUD routes beyond enc_address addition
