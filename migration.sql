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
