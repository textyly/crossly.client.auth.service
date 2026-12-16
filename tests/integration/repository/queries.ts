export const selectLedger = 'SELECT name FROM schema_migrations ORDER BY name';

export const refuseLedgerRows = `
    CREATE TABLE made (id INT);
    CREATE FUNCTION refuse() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$;
    CREATE TRIGGER refuse BEFORE INSERT ON schema_migrations FOR EACH ROW EXECUTE FUNCTION refuse();
`;

export const selectSteps = 'SELECT name FROM steps ORDER BY id';

export const selectHalfTable = "SELECT to_regclass('half') AS half";

export const selectMadeTable = "SELECT to_regclass('made') AS made";

export const countClients = 'SELECT count(*)::int AS count FROM clients';

export const countSignIns = 'SELECT count(*)::int AS count FROM sign_ins';

export function createDatabase(name: string): string {
    return `CREATE DATABASE ${name}`;
}

export function dropDatabase(name: string): string {
    return `DROP DATABASE ${name} WITH (FORCE)`;
}
