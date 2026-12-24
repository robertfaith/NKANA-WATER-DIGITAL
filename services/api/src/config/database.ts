import { Pool, PoolClient, QueryResultRow } from "pg";
import { env } from "./env";

export const pool = new Pool({ connectionString: env.databaseUrl });

export async function query<T extends QueryResultRow = any>(
  text: string,
  params: unknown[] = [],
  client?: PoolClient,
): Promise<T[]> {
  const res = await (client ?? pool).query<T>(text, params as any[]);
  return res.rows;
}

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
