# CRUD APIs Design

**Date:** 2026-07-08  
**Scope:** REST CRUD endpoints for `department`, `inventory`, `address_store` tables. Extends existing `server.js` and `queries.js`.

---

## Goal

Expose full CRUD REST APIs for all three DB tables, wired to the PostgreSQL layer via `queries.js`.

---

## File Structure

```
MSF_SERVER/
├── routes/
│   ├── department.js     ← new: Express router for /api/departments
│   ├── inventory.js      ← new: Express router for /api/inventories
│   └── address.js        ← new: Express router for /api/addresses
├── queries.js            ← add 9 new functions (getAll, update, delete per table)
└── server.js             ← mount 3 routers, no other changes
```

---

## Endpoints

All routes mounted under `/api/*`.

### Department — `/api/departments`

| Method | Path | Action | Body |
|---|---|---|---|
| GET | `/api/departments` | list all | — |
| GET | `/api/departments/:id` | get one | — |
| POST | `/api/departments` | create | `{ name, created_at }` |
| PUT | `/api/departments/:id` | update | `{ name }` |
| DELETE | `/api/departments/:id` | delete | — |

### Inventory — `/api/inventories`

| Method | Path | Action | Body |
|---|---|---|---|
| GET | `/api/inventories` | list all | — |
| GET | `/api/inventories/:id` | get one | — |
| POST | `/api/inventories` | create | `{ name, department_id, created_at }` |
| PUT | `/api/inventories/:id` | update | `{ name, department_id }` |
| DELETE | `/api/inventories/:id` | delete | — |

### Address — `/api/addresses`

| Method | Path | Action | Body |
|---|---|---|---|
| GET | `/api/addresses` | list all | — |
| GET | `/api/addresses/:id` | get one | — |
| POST | `/api/addresses` | create | `{ enc_address, inventory_id, created_at }` |
| PUT | `/api/addresses/:id` | update | `{ enc_address, inventory_id }` |
| DELETE | `/api/addresses/:id` | delete | — |

---

## Response Format

### Success

```json
{ "success": true, "data": <row or array> }
```

- GET list → `200`, `data` is array
- GET one → `200`, `data` is single object
- POST → `201`, `data` is created row
- PUT → `200`, `data` is updated row
- DELETE → `200`, `data` is deleted row

### Error

```json
{ "success": false, "message": "<description>", "code": <status> }
```

| Scenario | Status |
|---|---|
| Missing required fields | `400` |
| Record not found (GET/PUT/DELETE with no matching id) | `404` |
| DB error | `500` |

---

## `queries.js` Additions

9 new async functions added to the existing file:

| Function | Signature | SQL |
|---|---|---|
| `getAllDepartments` | `()` | `SELECT * FROM department ORDER BY created_at DESC` |
| `updateDepartment` | `(id, name)` | `UPDATE department SET name=$2 WHERE id=$1 RETURNING *` |
| `deleteDepartment` | `(id)` | `DELETE FROM department WHERE id=$1 RETURNING *` |
| `getAllInventories` | `()` | `SELECT * FROM inventory ORDER BY created_at DESC` |
| `updateInventory` | `(id, name, department_id)` | `UPDATE inventory SET name=$2, department_id=$3 WHERE id=$1 RETURNING *` |
| `deleteInventory` | `(id)` | `DELETE FROM inventory WHERE id=$1 RETURNING *` |
| `getAllAddresses` | `()` | `SELECT * FROM address_store ORDER BY created_at DESC` |
| `updateAddress` | `(id, enc_address, inventory_id)` | `UPDATE address_store SET enc_address=$2, inventory_id=$3 WHERE id=$1 RETURNING *` |
| `deleteAddress` | `(id)` | `DELETE FROM address_store WHERE id=$1 RETURNING *` |

All use parameterized queries. `RETURNING *` on UPDATE/DELETE enables 404 detection (empty result = no row matched).

---

## `server.js` Changes

Add 6 lines — 2 per router:

```js
const departmentRouter = require('./routes/department');
const inventoryRouter = require('./routes/inventory');
const addressRouter = require('./routes/address');

app.use('/api/departments', departmentRouter);
app.use('/api/inventories', inventoryRouter);
app.use('/api/addresses', addressRouter);
```

No other changes to `server.js`.

---

## Validation Rules

PUT requests — all fields required (no partial update):
- `department`: `name`
- `inventory`: `name`, `department_id`
- `address`: `enc_address`, `inventory_id`

POST requests — all fields required:
- `department`: `name`, `created_at`
- `inventory`: `name`, `department_id`, `created_at`
- `address`: `enc_address`, `inventory_id`, `created_at`

Missing any required field → `400` response.

---

## Out of Scope

- Authentication / authorization
- Pagination on list endpoints
- Partial update (PATCH)
- Frontend changes
