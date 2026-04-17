# Dealer Invoice & Payment Tracker

This project implements the architecture described in `DEALER_INVOICE_PAYMENT_TRACKER.md`:

- AngularJS (frontend) -> REST API (backend)
- Relational SQL (schema + stored procedures) for real-time invoice balances and KPI calculations (including a DSO-style metric)

## Prerequisites

- Node.js 18+ (for REST API + static frontend serving)
- Microsoft SQL Server 2019+ (for database + stored procedures)
- SQL Server Management Studio (or Azure Data Studio) to run SQL scripts

## Database setup (SQL Server)

1. Create a database (example: `DealerInvoiceDb`).
2. Open query window for that database and run scripts in order:
   - `db/schema.sql`
   - `db/stored_procs.sql`
   - `db/seed.sql`
3. Ensure SQL Server is reachable from local machine (`localhost:1433` by default).

## Backend setup

1. Copy env:
   - Create `backend/.env` from `backend/.env.example`
2. Update `backend/.env` values for your SQL Server credentials.
3. Install + run:
   - `cd backend`
   - `npm install`
   - `npm start`

The backend also serves the frontend at `http://localhost:3000/`.

Health check endpoint: `http://localhost:3000/api/health`

## Testing

From `backend/`:

- `npm test` runs API integration tests (Jest + Supertest, mocked DB layer).
- `npm run test:api` runs only API tests.
- `npm run test:sql` validates required stored procedures exist in your connected SQL Server database.

## Frontend usage

- Open the app in your browser
- Select a dealer
- View invoice balances + computed statuses (OPEN / PARTIAL / PAID)
- Record a single-invoice payment
- Record multi-invoice allocations (allocates one payment across multiple invoices)
- Export a dealer statement (date range) as JSON
- View an audit trail of recorded payments/allocations

## API endpoints

- `GET /api/health`
- `GET /api/dealers`
- `GET /api/dealers/:dealerId/invoices`
- `GET /api/dealers/:dealerId/kpi`
- `GET /api/dealers/:dealerId/statement?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD`
- `POST /api/payments`
- `GET /api/payments/audit`

