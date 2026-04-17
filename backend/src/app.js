const express = require("express");
const cors = require("cors");
const path = require("path");

const dealerRoutes = require("./routes/dealers");
const paymentRoutes = require("./routes/payments");
const { getPool } = require("./db");

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/health", async (_req, res) => {
    try {
      await getPool();
      res.json({ status: "ok", database: "connected" });
    } catch (error) {
      res.status(500).json({ status: "error", database: error.message });
    }
  });

  app.use("/api/dealers", dealerRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("*", (_req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", "index.html"));
  });

  return app;
}

module.exports = { createApp };
