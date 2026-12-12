# Coolmate Seed Data V3 — Medium

SQL Server 2019+; schema and procedures from the supplied Coolmate project ZIP. Full replacement dataset for an **empty test database**, not an incremental migration from V2.

## Size
26 tables, 7,559 rows: 100 products (90 DANG_BAN, 10 NGUNG_BAN), 900 variants (9 per product), 900 stock records, 150 customers, 500 orders, 1,500 order lines, 200 reviews, 80 return requests. 15 categories, 11 promotions. Existing V2 product IDs 1–40, customer IDs 1–40, order IDs 1–120 and demo login hashes retained; inventory, coupon usage and membership tiers reconciled. Product ID 101 remains free for procedure 2.1.1 testing.

## Install safely (Windows / Git Bash)
1. Stop Next.js with Ctrl+C. Back up `sql/Seed.sql` (e.g. `cp sql/Seed.sql ../Seed_v2_backup.sql`) and keep the old database.
2. Copy **only** this folder's `Seed.sql` into the project's `sql/Seed.sql`. The numbered SQL files are reference modules; do not execute them separately. `Seed.sql` includes the same inserts and verification within a single transaction and has no GO separators. It refuses nonempty tables and does not drop or delete databases.
3. In `.env.local`, keep the existing DB_SERVER, DB_PORT, DB_USER, DB_PASSWORD and other settings. Change only DB_NAME to `Coolmate_V3` (or a new unused database name). Do not commit `.env.local`. If DB_NAME is also set in your shell, unset it or change it, because db-init prioritizes environment variables.
4. From the project root, run `npm run db:init`. The existing db-init.mjs creates the database, runs Chuong1.sql then Chuong2.sql then Seed.sql. Expected 26 tables and 7559 rows. Do not use `npm run db:reset` on your existing database; that command drops it.
5. Run `npm run dev`, open http://localhost:3000/products (expected 90 active products before filtering; frontend pagination may apply). Verify /login and admin screens.
6. To switch back to V2, stop web, restore the old Seed.sql if desired, set DB_NAME=Coolmate in .env.local, and start web again; no need to reinitialize.

## Demo credentials (local testing only)
Existing V2 login credentials retained, including admin/admin123 and khach01/123456; new customers khach41 through khach150 use 123456. Synthetic names, addresses, email domains example.invalid and phone placeholders. Do not use these credentials in a public deployment.

## Validation
Generated rows were inserted into SQLite using the supplied SQL Server table DDL adapted for SQLite (PK, FK, UNIQUE, filtered indexes, NOT NULL, CHECK); integrity and foreign key checks passed. Python additionally checked string lengths, variant prices, order totals/payment amounts, completed-order reviews, returns within 60 days, nonnegative point balances, held stock, and local image path existence. SQL Server verification inside Seed.sql runs after inserts and rolls back on errors. Actual SQL Server execution and web testing still need to be performed on your machine. SQL Server triggers were reviewed, not executed by SQLite. Image files reuse the seven existing project images; no new photography included. All dates are fixed synthetic dates for this demo, not dynamically refreshed.

`counts.csv` contains exact expected counts. `validation.json` includes order/status counts. Existing V2 records are retained with selected derived data reconciled; new orders and reviews are synthetic. No application code or database schema changed.
