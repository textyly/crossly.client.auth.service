export const pingDatabase = 'SELECT 1';

export const insertClient = 'INSERT INTO clients (client_id) VALUES ($1)';

export const selectSession = `SELECT s.client_id, s.expires_at, i.provider, i.email
FROM sessions s
LEFT JOIN identities i ON i.client_id = s.client_id
WHERE s.id_hash = $1 AND s.expires_at > now()`;

export const insertSession = 'INSERT INTO sessions (id_hash, client_id, expires_at) VALUES ($1, $2, $3)';

export const extendSession = `WITH s AS (
    UPDATE sessions SET expires_at = $2
    WHERE id_hash = $1 AND expires_at > now()
    RETURNING client_id, expires_at
)
SELECT s.client_id, s.expires_at, i.provider, i.email
FROM s
LEFT JOIN identities i ON i.client_id = s.client_id`;

export const deleteSession = 'DELETE FROM sessions WHERE id_hash = $1';

export const selectAccount = 'SELECT client_id FROM identities WHERE provider = $1 AND subject = $2';

export const insertIdentity = 'INSERT INTO identities (provider, subject, client_id, email) VALUES ($1, $2, $3, $4)';

export const updateLastSignIn = 'UPDATE identities SET last_login_at = now(), email = $3 WHERE provider = $1 AND subject = $2';

export const insertSignIn = 'INSERT INTO sign_ins (id_hash, kind, content, expires_at) VALUES ($1, $2, $3, $4)';

export const takeSignIn = 'DELETE FROM sign_ins WHERE id_hash = $1 AND kind = $2 AND expires_at > now() RETURNING content';

export const deleteExpiredSignIns = 'DELETE FROM sign_ins WHERE expires_at <= now()';
