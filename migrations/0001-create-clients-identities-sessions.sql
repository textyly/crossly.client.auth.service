CREATE TABLE clients (
    client_id  uuid PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE identities (
    provider      text NOT NULL,
    subject       text NOT NULL,
    client_id     uuid NOT NULL UNIQUE REFERENCES clients ON DELETE CASCADE,
    email         text,
    created_at    timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (provider, subject)
);

CREATE TABLE sessions (
    id_hash    bytea PRIMARY KEY,
    client_id  uuid NOT NULL REFERENCES clients ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
);

CREATE INDEX sessions_client_id ON sessions (client_id);

CREATE TABLE sign_ins (
    id_hash    bytea PRIMARY KEY,
    kind       text NOT NULL,
    content    jsonb NOT NULL,
    expires_at timestamptz NOT NULL
);
