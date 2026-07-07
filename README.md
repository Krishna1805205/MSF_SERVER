# MSF Server — Inventory Network Status Checker

A Node.js/Express server for managing and monitoring network inventory across departments. IP addresses can be stored encrypted (AES-256-GCM). Write operations can be protected with an admin password. Both features are controlled by feature toggles in `.env`.

---

## Prerequisites

| Requirement | Version |
|---|---|
| Node.js | v16.9 or higher (v18+ recommended) |
| npm | v8 or higher |
| PostgreSQL | v13 or higher (remote or local) |

---

## 1. Clone the Repository

**Windows (Command Prompt / PowerShell):**
```cmd
git clone <repo-url>
cd MSF_SERVER
```

**Linux / macOS:**
```bash
git clone <repo-url>
cd MSF_SERVER
```

---

## 2. Install Dependencies

**Windows:**
```cmd
npm install
```

**Linux / macOS:**
```bash
npm install
```

---

## 3. Set Up the Database

You need a running PostgreSQL instance with a database created. Connect to it and run the migration file to create the tables.

**Windows (using psql):**
```cmd
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migration.sql
```

**Linux / macOS:**
```bash
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migration.sql
```

This creates two tables:
- `department` — stores department records
- `inventory` — stores inventory items with IP addresses (encrypted if `ENCRYPT_IP=true`), linked to a department

To re-run the migration on a fresh database (drops existing tables first):

**Windows:**
```cmd
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -c "DROP TABLE IF EXISTS inventory, department CASCADE;"
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migration.sql
```

**Linux / macOS:**
```bash
PGPASSWORD=<password> psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -c "DROP TABLE IF EXISTS inventory, department CASCADE;"
PGPASSWORD=<password> psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migration.sql
```

---

## 4. Configure Environment Variables

Copy the example file and fill in your values:

**Windows:**
```cmd
copy .env.example .env
```

**Linux / macOS:**
```bash
cp .env.example .env
```

Open `.env` and set the following:

```env
DB_HOST=<your-postgres-host>
DB_PORT=5432
DB_USER=<your-postgres-user>
DB_PASSWORD=<your-postgres-password>
DB_NAME=<your-database-name>
ADMIN_PASSWORD_HASH=<bcrypt-hash-of-admin-password>
ENCRYPTION_KEY=<64-char-hex-string>
AUTH_ENABLED=true
ENCRYPT_IP=true
```

### Generate `ADMIN_PASSWORD_HASH`

Replace `yourpassword` with the password you want:

**Windows / Linux / macOS:**
```bash
node -e "const b = require('bcryptjs'); b.hash('yourpassword', 10).then(h => console.log(h))"
```

Paste the printed hash into `.env` as `ADMIN_PASSWORD_HASH`.

### Generate `ENCRYPTION_KEY`

**Windows / Linux / macOS:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the printed 64-character hex string into `.env` as `ENCRYPTION_KEY`.

> **Important:** Never commit `.env` to version control. It is listed in `.gitignore`.

---

## 5. Feature Toggles

Both toggles can be changed in `.env` and take effect on server restart.

### `AUTH_ENABLED`

| Value | Behaviour |
|---|---|
| `true` | Write operations (POST, PUT, DELETE) require `Authorization: Bearer <password>`. The frontend shows a password popup before any create or edit action. |
| `false` | All requests are allowed without a password. The frontend skips the password popup entirely. |

### `ENCRYPT_IP`

| Value | Behaviour |
|---|---|
| `true` | IP addresses are encrypted with AES-256-GCM before being stored in the database. They are decrypted transparently on read. |
| `false` | IP addresses are stored as plaintext. |

> **Note:** The server auto-detects whether a stored IP is encrypted or plaintext, so toggling `ENCRYPT_IP` will not corrupt existing rows — old and new data coexist safely.

---

## 6. Run the Server

**Windows:**
```cmd
node server.js
```

**Linux / macOS:**
```bash
node server.js
```

On successful startup you will see:
```
DB health check passed.
Server Running on http://localhost:3000
```

If the database is unreachable you will see:
```
DB health check failed: <error details>
```
and the process will exit. Check your `.env` values and confirm the database is reachable.

---

## 7. Open the UI

Open your browser and go to:
```
http://localhost:3000
```

---

## API Overview

### Config

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/config` | ❌ Open | Returns current feature toggle state (`authEnabled`, `encryptIp`) |

### Core Business APIs (`/api/core`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/core/departments` | ✅ When enabled | Create a department |
| GET | `/api/core/departments` | ❌ Open | List all departments |
| POST | `/api/core/inventories` | ✅ When enabled | Create an inventory item with IP |
| GET | `/api/core/inventories?department_id=<id>` | ❌ Open | List inventories for a department (no IP returned) |
| GET | `/api/core/inventories/:id` | ❌ Open | Get single inventory with IP |
| GET | `/api/core/check-status?department_id=<id>` | ❌ Open | Ping all inventories for a department |
| GET | `/api/core/inventories/:id/check-status` | ❌ Open | Ping a single inventory |

### Raw CRUD APIs

| Prefix | Auth | Description |
|---|---|---|
| `/api/departments` | ✅ Writes when enabled | Full CRUD for departments |
| `/api/inventories` | ✅ Writes when enabled | Full CRUD for inventories |

### Authentication

When `AUTH_ENABLED=true`, write operations (POST, PUT, DELETE) require:
```
Authorization: Bearer <admin-password>
```

---

## Project Structure

```
MSF_SERVER/
├── middleware/
│   └── auth.js          — admin password check (respects AUTH_ENABLED toggle)
├── routes/
│   ├── core.js          — business API endpoints
│   ├── department.js    — raw CRUD for departments
│   └── inventory.js     — raw CRUD for inventories
├── utils/
│   └── crypto.js        — AES-256-GCM encrypt/decrypt (respects ENCRYPT_IP toggle)
├── db.js                — PostgreSQL connection pool
├── queries.js           — all database query functions
├── server.js            — Express app entry point, exposes /api/config
├── migration.sql        — database schema
├── index.html           — frontend UI
├── script.js            — frontend JavaScript
├── style.css            — frontend styles
├── .env.example         — environment variable template
└── package.json
```

---

## Changing the Admin Password

Generate a new hash and update `.env`:

```bash
node -e "const b = require('bcryptjs'); b.hash('newpassword', 10).then(h => console.log(h))"
```

Replace `ADMIN_PASSWORD_HASH` in `.env` and restart the server.

---

## Rotating the Encryption Key

> **Warning:** Rotating the key will make all previously encrypted IP addresses unreadable unless you migrate the data first.

1. Generate a new key:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Write a migration script that reads all inventory rows, decrypts with the old key, re-encrypts with the new key, and updates each row.
3. Replace `ENCRYPTION_KEY` in `.env`.
4. Restart the server.
