const express = require("express");
const { sql, getPool } = require("../db");

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .query("SELECT dealer_id, dealer_name FROM Dealers ORDER BY dealer_name");
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch dealers", error: error.message });
  }
});

router.get("/:dealerId/invoices", async (req, res) => {
  try {
    const dealerId = Number(req.params.dealerId);
    const pool = await getPool();
    const result = await pool
      .request()
      .input("dealer_id", sql.Int, dealerId)
      .execute("sp_GetDealerInvoicesWithBalance");

    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch invoices", error: error.message });
  }
});

router.get("/:dealerId/kpi", async (req, res) => {
  try {
    const dealerId = Number(req.params.dealerId);
    const pool = await getPool();
    const result = await pool
      .request()
      .input("dealer_id", sql.Int, dealerId)
      .execute("sp_GetDealerKpi");
    res.json(result.recordset[0] || {});
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch KPI", error: error.message });
  }
});

router.get("/:dealerId/statement", async (req, res) => {
  try {
    const dealerId = Number(req.params.dealerId);
    const { fromDate, toDate } = req.query;
    if (!fromDate || !toDate) {
      return res.status(400).json({ message: "fromDate and toDate are required" });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("dealer_id", sql.Int, dealerId)
      .input("from_date", sql.Date, fromDate)
      .input("to_date", sql.Date, toDate)
      .execute("sp_GetDealerStatement");

    return res.json({
      dealerId,
      fromDate,
      toDate,
      rows: result.recordset,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to generate statement", error: error.message });
  }
});

module.exports = router;
