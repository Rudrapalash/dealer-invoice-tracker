const request = require("supertest");

jest.mock("../src/db", () => {
  const executeMock = jest.fn();
  const queryMock = jest.fn();
  const requestMock = jest.fn(() => ({
    input: jest.fn().mockReturnThis(),
    execute: executeMock,
    query: queryMock,
  }));
  const getPool = jest.fn(async () => ({ request: requestMock }));
  const sql = {
    Int: "Int",
    Date: "Date",
    Decimal: () => "Decimal",
    NVarChar: Object.assign(() => "NVarChar", { MAX: "MAX" }),
    MAX: "MAX",
  };

  return {
    sql,
    getPool,
    __mocks: { executeMock, queryMock, requestMock },
  };
});

const { createApp } = require("../src/app");
const db = require("../src/db");

describe("API integration tests", () => {
  let app;

  beforeEach(() => {
    app = createApp();
    db.getPool.mockClear();
    db.__mocks.executeMock.mockReset();
    db.__mocks.queryMock.mockReset();
  });

  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("GET /api/dealers returns dealer list", async () => {
    db.__mocks.queryMock.mockResolvedValueOnce({
      recordset: [{ dealer_id: 1, dealer_name: "Alpha Motors" }],
    });

    const res = await request(app).get("/api/dealers");
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test("GET /api/dealers/:id/invoices returns invoice balances", async () => {
    db.__mocks.executeMock.mockResolvedValueOnce({
      recordset: [{ invoice_id: 1, status: "PARTIAL" }],
    });

    const res = await request(app).get("/api/dealers/1/invoices");
    expect(res.statusCode).toBe(200);
    expect(res.body[0].status).toBe("PARTIAL");
  });

  test("POST /api/payments validates payload", async () => {
    const res = await request(app).post("/api/payments").send({});
    expect(res.statusCode).toBe(400);
  });

  test("POST /api/payments records payment", async () => {
    db.__mocks.executeMock.mockResolvedValueOnce({});

    const res = await request(app)
      .post("/api/payments")
      .send({
        dealerId: 1,
        paymentDate: "2026-04-01",
        amount: 1000,
        referenceNo: "R1",
        notes: "ok",
        allocations: [{ invoice_id: 1, allocated_amount: 1000 }],
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe("Payment recorded successfully");
  });

  test("GET /api/payments/audit returns records", async () => {
    db.__mocks.queryMock.mockResolvedValueOnce({
      recordset: [{ audit_id: 1, event_type: "PAYMENT_ALLOCATED" }],
    });

    const res = await request(app).get("/api/payments/audit");
    expect(res.statusCode).toBe(200);
    expect(res.body[0].event_type).toBe("PAYMENT_ALLOCATED");
  });
});
