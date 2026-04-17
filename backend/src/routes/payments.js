const express = require("express");
const { sql, getPool } = require("../db");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { dealerId, paymentDate, amount, referenceNo, notes, allocations } = req.body;
    if (!dealerId || !paymentDate || !amount || !Array.isArray(allocations)) {
      return res.status(400).json({ message: "Invalid payload" });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("dealer_id", sql.Int, Number(dealerId))
      .input("payment_date", sql.Date, paymentDate)
      .input("amount", sql.Decimal(18, 2), Number(amount))
      .input("reference_no", sql.NVarChar(100), referenceNo || null)
      .input("notes", sql.NVarChar(500), notes || null)
      .input("allocations", sql.NVarChar(sql.MAX), JSON.stringify(allocations))
      .execute("sp_RecordPaymentAllocation");

    return res.status(201).json({ message: "Payment recorded successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to record payment", error: error.message });
  }
});

router.get("/audit", async (_req, res) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .query(
        "SELECT TOP 100 audit_id, event_type, entity_id, details, created_at FROM PaymentAuditTrail ORDER BY audit_id DESC"
      );
    return res.json(result.recordset);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch audit trail", error: error.message });
  }
});

module.exports = router;
