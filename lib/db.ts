import sql from "mssql";

const config: sql.config = {
  server: process.env.DB_SERVER || "localhost",
  port: Number(process.env.DB_PORT || 1433),
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "Coolmate",
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

declare global {
  // eslint-disable-next-line no-var
  var __coolmatePool: Promise<sql.ConnectionPool> | undefined;
}

export function getPool(): Promise<sql.ConnectionPool> {
  if (!globalThis.__coolmatePool) {
    globalThis.__coolmatePool = new sql.ConnectionPool(config).connect();
  }
  return globalThis.__coolmatePool;
}

export async function query<T = unknown>(
  text: string,
  params: Record<string, { type: sql.ISqlType | (() => sql.ISqlType); value: unknown }> = {}
): Promise<T[]> {
  const pool = await getPool();
  const request = pool.request();
  for (const [name, param] of Object.entries(params)) {
    request.input(name, param.type as sql.ISqlType, param.value);
  }
  const result = await request.query(text);
  return result.recordset as T[];
}

export async function execute<T = unknown>(
  procedure: string,
  params: Record<string, { type: sql.ISqlType | (() => sql.ISqlType); value: unknown }> = {}
): Promise<T[]> {
  const pool = await getPool();
  const request = pool.request();
  for (const [name, param] of Object.entries(params)) {
    request.input(name, param.type as sql.ISqlType, param.value);
  }
  const result = await request.execute(procedure);
  return (result.recordset || []) as T[];
}

export { sql };
