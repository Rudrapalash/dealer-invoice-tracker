require("dotenv").config();
const { getPool } = require("../src/db");

const requiredProcedures = [
  "sp_GetDealerInvoicesWithBalance",
  "sp_RecordPaymentAllocation",
  "sp_GetDealerStatement",
  "sp_GetDealerKpi",
];

async function run() {
  try {
    const requiredEnv = [
      "DB_USER",
      "DB_PASSWORD",
      "DB_SERVER",
      "DB_NAME",
    ];
    const missingEnv = requiredEnv.filter((k) => !process.env[k]);
    if (missingEnv.length) {
      console.error(
        `Missing required env vars for SQL check: ${missingEnv.join(", ")}`
      );
      console.error("Create backend/.env from backend/.env.example first.");
      process.exitCode = 1;
      return;
    }

    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT p.name AS proc_name
      FROM sys.procedures p
      ORDER BY p.name
    `);

    const found = new Set(result.recordset.map((r) => r.proc_name));
    const missing = requiredProcedures.filter((proc) => !found.has(proc));

    if (missing.length) {
      console.error("Missing stored procedures:", missing.join(", "));
      process.exitCode = 1;
      return;
    }

    console.log("All required stored procedures are present.");
  } catch (error) {
    console.error("Stored procedure check failed:", error.message);
    process.exitCode = 1;
  }
}

run();
