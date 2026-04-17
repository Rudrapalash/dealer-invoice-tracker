(function () {
  const app = angular.module("dealerInvoiceApp", []);

  app.controller("MainController", function ($http) {
    const vm = this;
    vm.dealers = [];
    vm.invoices = [];
    vm.auditRecords = [];
    vm.kpi = null;
    vm.selectedDealerId = null;
    vm.message = "";
    vm.error = "";
    vm.statement = { fromDate: null, toDate: null };
    vm.payment = {
      paymentDate: null,
      amount: null,
      referenceNo: "",
      notes: "",
      allocations: [{ invoice_id: null, allocated_amount: null }],
    };

    vm.extractError = function (err, fallbackMessage) {
      const backendError = err?.data?.error ? ` (${err.data.error})` : "";
      const baseMessage = err?.data?.message || fallbackMessage;
      return `${baseMessage}${backendError}`;
    };

    vm.loadDealers = function () {
      vm.error = "";
      $http
        .get("/api/dealers")
        .then((res) => {
          vm.dealers = res.data;
          if (!vm.dealers.length) {
            vm.error = "No dealers found. Check if seed data has been loaded.";
          }
        })
        .catch((err) => {
          vm.dealers = [];
          vm.error = vm.extractError(
            err,
            "Unable to load dealers. Check backend and database connection."
          );
        });
    };

    vm.loadDealerData = function () {
      if (!vm.selectedDealerId) return;
      vm.error = "";
      $http
        .get(`/api/dealers/${vm.selectedDealerId}/invoices`)
        .then((res) => {
          vm.invoices = res.data;
        })
        .catch((err) => {
          vm.invoices = [];
          vm.error = vm.extractError(err, "Failed to load dealer invoices.");
        });
      $http
        .get(`/api/dealers/${vm.selectedDealerId}/kpi`)
        .then((res) => {
          vm.kpi = res.data;
        })
        .catch((err) => {
          vm.kpi = null;
          vm.error = vm.extractError(err, "Failed to load dealer KPI.");
        });
    };

    vm.addAllocation = function () {
      vm.payment.allocations.push({ invoice_id: null, allocated_amount: null });
    };

    vm.submitPayment = function () {
      const payload = {
        dealerId: vm.selectedDealerId,
        paymentDate: vm.payment.paymentDate,
        amount: vm.payment.amount,
        referenceNo: vm.payment.referenceNo,
        notes: vm.payment.notes,
        allocations: vm.payment.allocations
          .filter((a) => a.invoice_id && a.allocated_amount)
          .map((a) => ({
            invoice_id: Number(a.invoice_id),
            allocated_amount: Number(a.allocated_amount),
          })),
      };

      $http
        .post("/api/payments", payload)
        .then(() => {
          vm.message = "Payment recorded.";
          vm.payment = {
            paymentDate: null,
            amount: null,
            referenceNo: "",
            notes: "",
            allocations: [{ invoice_id: null, allocated_amount: null }],
          };
          vm.loadDealerData();
          vm.loadAudit();
        })
        .catch((err) => {
          vm.message = err?.data?.message || "Failed to record payment.";
          vm.error = vm.extractError(err, "Payment request failed.");
        });
    };

    vm.exportStatement = function () {
      if (!vm.statement.fromDate || !vm.statement.toDate) {
        vm.message = "Please pick from and to dates.";
        return;
      }
      $http
        .get(`/api/dealers/${vm.selectedDealerId}/statement`, {
          params: {
            fromDate: vm.statement.fromDate,
            toDate: vm.statement.toDate,
          },
        })
        .then((res) => {
          const blob = new Blob([JSON.stringify(res.data, null, 2)], {
            type: "application/json",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `dealer-${vm.selectedDealerId}-statement.json`;
          a.click();
          URL.revokeObjectURL(url);
        })
        .catch((err) => {
          vm.message = err?.data?.message || "Failed to export statement.";
          vm.error = vm.extractError(err, "Statement export failed.");
        });
    };

    vm.loadAudit = function () {
      $http
        .get("/api/payments/audit")
        .then((res) => {
          vm.auditRecords = res.data;
        })
        .catch((err) => {
          vm.auditRecords = [];
          vm.error = vm.extractError(err, "Failed to load audit trail.");
        });
    };

    vm.loadDealers();
    vm.loadAudit();
  });
})();
