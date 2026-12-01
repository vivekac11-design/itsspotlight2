import { Pool, PoolClient } from "pg";
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 20 });
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try { await client.query("BEGIN"); const res = await fn(client); await client.query("COMMIT"); return res; }
  catch (e) { await client.query("ROLLBACK"); throw e; }
  finally { client.release(); }
}
