CREATE OR ALTER PROCEDURE sp_GetDealerInvoicesWithBalance
    @dealer_id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        i.invoice_id,
        i.invoice_number,
        i.invoice_date,
        i.due_date,
        i.invoice_amount,
        ISNULL(SUM(pa.allocated_amount), 0) AS paid_amount,
        i.invoice_amount - ISNULL(SUM(pa.allocated_amount), 0) AS balance_amount,
        CASE
            WHEN i.invoice_amount - ISNULL(SUM(pa.allocated_amount), 0) <= 0 THEN 'PAID'
            WHEN ISNULL(SUM(pa.allocated_amount), 0) = 0 THEN 'OPEN'
            ELSE 'PARTIAL'
        END AS status
    FROM Invoices i
    LEFT JOIN PaymentAllocations pa ON pa.invoice_id = i.invoice_id
    WHERE i.dealer_id = @dealer_id
    GROUP BY
        i.invoice_id,
        i.invoice_number,
        i.invoice_date,
        i.due_date,
        i.invoice_amount
    ORDER BY i.invoice_date DESC;
END;
GO

CREATE OR ALTER PROCEDURE sp_RecordPaymentAllocation
    @dealer_id INT,
    @payment_date DATE,
    @amount DECIMAL(18,2),
    @reference_no NVARCHAR(100),
    @notes NVARCHAR(500),
    @allocations NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @total_alloc DECIMAL(18,2);
    DECLARE @payment_id INT;

    BEGIN TRANSACTION;

    SELECT @total_alloc = ISNULL(SUM(allocated_amount), 0)
    FROM OPENJSON(@allocations)
    WITH (
        invoice_id INT '$.invoice_id',
        allocated_amount DECIMAL(18,2) '$.allocated_amount'
    );

    IF @total_alloc <> @amount
    BEGIN
        RAISERROR ('Allocation total must exactly match payment amount.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END

    INSERT INTO Payments (dealer_id, payment_date, amount, reference_no, notes)
    VALUES (@dealer_id, @payment_date, @amount, @reference_no, @notes);

    SET @payment_id = SCOPE_IDENTITY();

    INSERT INTO PaymentAllocations (payment_id, invoice_id, allocated_amount)
    SELECT
        @payment_id,
        invoice_id,
        allocated_amount
    FROM OPENJSON(@allocations)
    WITH (
        invoice_id INT '$.invoice_id',
        allocated_amount DECIMAL(18,2) '$.allocated_amount'
    );

    INSERT INTO PaymentAuditTrail (event_type, entity_id, details)
    VALUES (
        'PAYMENT_ALLOCATED',
        @payment_id,
        CONCAT(
            'Dealer=', @dealer_id,
            '; Amount=', @amount,
            '; Ref=', ISNULL(@reference_no, ''),
            '; AllocationCount=',
            (
                SELECT COUNT(*)
                FROM OPENJSON(@allocations)
            )
        )
    );

    COMMIT TRANSACTION;
END;
GO

CREATE OR ALTER PROCEDURE sp_GetDealerStatement
    @dealer_id INT,
    @from_date DATE,
    @to_date DATE
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        i.invoice_id,
        i.invoice_number,
        i.invoice_date,
        i.due_date,
        i.invoice_amount,
        ISNULL(SUM(pa.allocated_amount), 0) AS paid_amount,
        i.invoice_amount - ISNULL(SUM(pa.allocated_amount), 0) AS balance_amount
    FROM Invoices i
    LEFT JOIN PaymentAllocations pa ON pa.invoice_id = i.invoice_id
    LEFT JOIN Payments p ON p.payment_id = pa.payment_id
    WHERE
        i.dealer_id = @dealer_id
        AND i.invoice_date BETWEEN @from_date AND @to_date
    GROUP BY
        i.invoice_id,
        i.invoice_number,
        i.invoice_date,
        i.due_date,
        i.invoice_amount
    ORDER BY i.invoice_date;
END;
GO

CREATE OR ALTER PROCEDURE sp_GetDealerKpi
    @dealer_id INT
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH InvoiceStats AS (
        SELECT
            i.invoice_id,
            i.invoice_amount,
            i.invoice_date,
            i.due_date,
            ISNULL(SUM(pa.allocated_amount), 0) AS paid_amount
        FROM Invoices i
        LEFT JOIN PaymentAllocations pa ON pa.invoice_id = i.invoice_id
        WHERE i.dealer_id = @dealer_id
        GROUP BY i.invoice_id, i.invoice_amount, i.invoice_date, i.due_date
    )
    SELECT
        COUNT(*) AS total_invoices,
        SUM(invoice_amount) AS total_billed,
        SUM(paid_amount) AS total_collected,
        SUM(invoice_amount - paid_amount) AS outstanding_balance,
        AVG(CAST(DATEDIFF(DAY, invoice_date, due_date) AS DECIMAL(18,2))) AS avg_credit_days,
        CASE
            WHEN SUM(invoice_amount) = 0 THEN 0
            ELSE (SUM(invoice_amount - paid_amount) / NULLIF(SUM(invoice_amount), 0)) * 30
        END AS dso_style_metric
    FROM InvoiceStats;
END;
GO
