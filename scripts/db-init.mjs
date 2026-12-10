import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import sql from "mssql";

function loadEnv() {
  const file = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    if (process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
    }
  }
}

loadEnv();

const database = process.env.DB_NAME || "Coolmate";
if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error("DB_NAME chỉ được chứa chữ, số và dấu gạch dưới.");
}

const config = {
  server: process.env.DB_SERVER || "localhost",
  port: Number(process.env.DB_PORT || 1433),
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true, enableArithAbort: true },
  pool: { max: 5, min: 0, idleTimeoutMillis: 10000 },
};

const reset = process.argv.includes("--reset");

function batches(text) {
  return text
    .split(/^\s*GO\s*$/gim)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function runFile(pool, file) {
  const text = fs.readFileSync(path.join(process.cwd(), "sql", file), "utf8");
  const parts = batches(text);
  for (let i = 0; i < parts.length; i += 1) {
    try {
      await pool.request().batch(parts[i]);
    } catch (err) {
      console.error(`\n[LỖI] ${file} - batch ${i + 1}/${parts.length}`);
      console.error(parts[i].slice(0, 400));
      throw err;
    }
  }
  console.log(`  ✓ ${file} (${parts.length} batch)`);
}

async function main() {
  const master = await sql.connect({ ...config, database: "master" });
  try {
    if (reset) {
      console.log(`• Xóa database ${database}...`);
      await master
        .request()
        .batch(
          `IF DB_ID(N'${database}') IS NOT NULL BEGIN ALTER DATABASE [${database}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${database}]; END`
        );
    }

    const exists = await master
      .request()
      .input("name", sql.NVarChar, database)
      .query("SELECT 1 AS ok FROM sys.databases WHERE name = @name");
    if (exists.recordset.length === 0) {
      console.log(`• Tạo database ${database}...`);
      await master.request().batch(`CREATE DATABASE [${database}];`);
    }
  } finally {
    await master.close();
  }

  const pool = await sql.connect({ ...config, database });
  try {
    const hasTables = await pool
      .request()
      .query("SELECT 1 AS ok FROM sys.tables WHERE name = 'TaiKhoan'");
    if (hasTables.recordset.length > 0) {
      throw new Error(
        `Database ${database} đã có dữ liệu. Chạy "npm run db:reset" nếu muốn tạo lại từ đầu.`
      );
    }

    console.log("• Tạo bảng, view...");
    await runFile(pool, "Chuong1.sql");
    console.log("• Tạo thủ tục, hàm, trigger...");
    await runFile(pool, "Chuong2.sql");
    console.log("• Nạp dữ liệu mẫu...");
    await runFile(pool, "Seed.sql");

    const counts = await pool.request().query(`
      SELECT t.name AS [table], SUM(p.rows) AS [rows]
      FROM sys.tables t
      JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0,1)
      GROUP BY t.name ORDER BY t.name`);
    console.log("\nSố dòng theo bảng:");
    for (const row of counts.recordset) {
      console.log(`  ${row.table.padEnd(20)} ${row.rows}`);
    }
    console.log(`\nDatabase ${database} sẵn sàng.`);
  } finally {
    await pool.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
