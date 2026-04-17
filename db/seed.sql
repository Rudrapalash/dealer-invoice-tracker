INSERT INTO Dealers (dealer_name) VALUES
('Alpha Motors'),
('Blue Sky Autos'),
('Cityline Trucks');

INSERT INTO Invoices (dealer_id, invoice_number, invoice_date, due_date, invoice_amount) VALUES
(1, 'INV-1001', '2026-03-01', '2026-03-31', 12000.00),
(1, 'INV-1002', '2026-03-15', '2026-04-14', 8000.00),
(1, 'INV-1003', '2026-04-01', '2026-05-01', 4000.00),
(2, 'INV-2001', '2026-02-20', '2026-03-22', 15000.00),
(2, 'INV-2002', '2026-03-10', '2026-04-09', 7000.00),
(3, 'INV-3001', '2026-01-25', '2026-02-24', 9500.00);

INSERT INTO Payments (dealer_id, payment_date, amount, reference_no, notes) VALUES
(1, '2026-03-20', 7000.00, 'ALPHA-PMT-01', 'Initial payment'),
(2, '2026-03-30', 5000.00, 'BLUE-PMT-01', 'Part payment');

INSERT INTO PaymentAllocations (payment_id, invoice_id, allocated_amount) VALUES
(1, 1, 7000.00),
(2, 4, 5000.00);

INSERT INTO PaymentAuditTrail (event_type, entity_id, details) VALUES
('SEED_PAYMENT', 1, 'Seed payment applied to INV-1001'),
('SEED_PAYMENT', 2, 'Seed payment applied to INV-2001');
