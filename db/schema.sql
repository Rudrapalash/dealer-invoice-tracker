CREATE TABLE Dealers (
    dealer_id INT IDENTITY(1,1) PRIMARY KEY,
    dealer_name NVARCHAR(150) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE Invoices (
    invoice_id INT IDENTITY(1,1) PRIMARY KEY,
    dealer_id INT NOT NULL,
    invoice_number NVARCHAR(50) NOT NULL UNIQUE,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    invoice_amount DECIMAL(18,2) NOT NULL CHECK (invoice_amount >= 0),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Invoices_Dealers FOREIGN KEY (dealer_id) REFERENCES Dealers(dealer_id)
);

CREATE TABLE Payments (
    payment_id INT IDENTITY(1,1) PRIMARY KEY,
    dealer_id INT NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(18,2) NOT NULL CHECK (amount > 0),
    reference_no NVARCHAR(100) NULL,
    notes NVARCHAR(500) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Payments_Dealers FOREIGN KEY (dealer_id) REFERENCES Dealers(dealer_id)
);

CREATE TABLE PaymentAllocations (
    allocation_id INT IDENTITY(1,1) PRIMARY KEY,
    payment_id INT NOT NULL,
    invoice_id INT NOT NULL,
    allocated_amount DECIMAL(18,2) NOT NULL CHECK (allocated_amount > 0),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_PaymentAllocations_Payments FOREIGN KEY (payment_id) REFERENCES Payments(payment_id),
    CONSTRAINT FK_PaymentAllocations_Invoices FOREIGN KEY (invoice_id) REFERENCES Invoices(invoice_id),
    CONSTRAINT UQ_PaymentAllocations UNIQUE (payment_id, invoice_id)
);

CREATE TABLE PaymentAuditTrail (
    audit_id INT IDENTITY(1,1) PRIMARY KEY,
    event_type NVARCHAR(50) NOT NULL,
    entity_id INT NOT NULL,
    details NVARCHAR(MAX) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
