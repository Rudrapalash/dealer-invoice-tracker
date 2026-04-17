const sql = require("mssql");
require("dotenv").config();

function parseServer(rawServer) {
  const value = (rawServer || "").trim();
  if (!value) return { server: "", instanceName: undefined };

  const parts = value.split("\\");
  if (parts.length === 2) {
    const host = parts[0] === "." ? "localhost" : parts[0];
    const instanceName = parts[1];
    return { server: host, instanceName };
  }

  if (value === ".") {
    return { server: "localhost", instanceName: undefined };
  }

  return { server: value, instanceName: undefined };
}

const parsedServer = parseServer(process.env.DB_SERVER);
const configuredPort = Number(process.env.DB_PORT || 1433);

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: parsedServer.server,
  database: process.env.DB_NAME,
  port: parsedServer.instanceName ? undefined : configuredPort,
  options: {
    encrypt: String(process.env.DB_ENCRYPT).toLowerCase() === "true",
    trustServerCertificate:
      String(process.env.DB_TRUST_CERT).toLowerCase() === "true",
    instanceName: parsedServer.instanceName,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let poolPromise;

function createTcpFallbackConfig() {
  if (!parsedServer.instanceName) return null;
  if (!Number.isFinite(configuredPort) || configuredPort <= 0) return null;

  return {
    ...dbConfig,
    port: configuredPort,
    options: {
      ...dbConfig.options,
      // Bypass SQL Browser instance lookup when direct TCP is available.
      instanceName: undefined,
    },
  };
}

function getPool() {
  if (!poolPromise) {
    poolPromise = sql.connect(dbConfig).catch(async (error) => {
      const tcpFallbackConfig = createTcpFallbackConfig();
      const canFallback =
        tcpFallbackConfig &&
        (error.code === "ETIMEOUT" ||
          /Failed to connect to .* in \d+ms/i.test(error.message || ""));

      if (!canFallback) {
        throw error;
      }

      return sql.connect(tcpFallbackConfig);
    });
  }
  return poolPromise;
}

module.exports = { sql, getPool };
