import { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
// eslint-disable-next-line no-unused-vars
import { getCreditsApi, payCreditApi, updateCreditApi } from "../api/sales.api";
import { formatKES } from "../utils/formatCurrency";
import toast from "react-hot-toast";

// ─── Status badge ──────────────────────────────────────────────
function StatusBadge({ status }) {
  const styles = {
    unpaid: "bg-yellow-50 text-yellow-700",
    partial: "bg-blue-50 text-blue-700",
    paid: "bg-green-50 text-green-700",
    overdue: "bg-red-50 text-red-600",
  };
  const labels = {
    unpaid: "Unpaid",
    partial: "Partial",
    paid: "Paid",
    overdue: "Overdue",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md
      text-xs font-semibold ${styles[status] || "bg-gray-100 text-gray-600"}`}
    >
      {labels[status] || status}
    </span>
  );
}

// ─── Record payment modal ──────────────────────────────────────
function PaymentModal({ credit, onClose, onPaid }) {
  const [form, setForm] = useState({
    amount: credit.balance,
    payment_method: "cash",
    transaction_ref: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || parseFloat(form.amount) <= 0)
      return toast.error("Enter a valid amount.");
    if (parseFloat(form.amount) > credit.balance)
      return toast.error(
        `Amount exceeds balance (${formatKES(credit.balance)}).`,
      );
    if (form.payment_method !== "cash" && !form.transaction_ref.trim())
      return toast.error("Transaction reference required.");

    setSaving(true);
    try {
      await payCreditApi(credit.id, {
        ...form,
        amount: parseFloat(form.amount),
      });
      toast.success("Payment recorded.");
      onPaid();
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.amount?.[0] ||
        err.response?.data?.detail ||
        "Failed to record payment.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const methods = [
    { id: "cash", label: "Cash", icon: "💵" },
    { id: "mpesa", label: "M-Pesa", icon: "📱" },
    { id: "equity", label: "Equity Till", icon: "🏦" },
  ];

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-0 max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Record Payment
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">{credit.buyer_name}</p>
          </div>
          <button onClick={onClose} className="btn-icon">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Balance info */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: "Total",
                  value: formatKES(credit.total_amount),
                  color: "text-gray-900",
                },
                {
                  label: "Paid",
                  value: formatKES(credit.amount_paid),
                  color: "text-primary-600",
                },
                {
                  label: "Balance",
                  value: formatKES(credit.balance),
                  color: "text-red-600",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-gray-50 rounded-xl p-3 text-center"
                >
                  <p className="text-xs text-gray-400 mb-1">{s.label}</p>
                  <p className={`text-sm font-bold ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Amount (KES) <span className="text-red-500">*</span>
              </label>
              <input
                name="amount"
                type="number"
                min="1"
                max={credit.balance}
                step="0.01"
                value={form.amount}
                onChange={handleChange}
                className="input-field text-lg font-bold"
              />
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, amount: credit.balance }))
                  }
                  className="btn-ghost text-xs text-primary-600 px-2 py-1"
                >
                  Full balance
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      amount: (parseFloat(credit.balance) / 2).toFixed(2),
                    }))
                  }
                  className="btn-ghost text-xs text-gray-500 px-2 py-1"
                >
                  Half
                </button>
              </div>
            </div>

            {/* Payment method */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {methods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        payment_method: m.id,
                        transaction_ref: "",
                      }))
                    }
                    className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border
                      text-xs font-semibold transition-all
                      ${
                        form.payment_method === m.id
                          ? "border-primary-400 bg-primary-50 text-primary-700"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                  >
                    <span className="text-lg">{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ref */}
            {form.payment_method !== "cash" && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Transaction Reference <span className="text-red-500">*</span>
                </label>
                <input
                  name="transaction_ref"
                  type="text"
                  value={form.transaction_ref}
                  onChange={handleChange}
                  className="input-field font-mono"
                  placeholder={
                    form.payment_method === "mpesa"
                      ? "e.g. QHJ7KL9234"
                      : "e.g. EQ20240312001"
                  }
                />
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Notes{" "}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                name="notes"
                type="text"
                value={form.notes}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g. Partial payment agreed"
              />
            </div>
          </div>

          <div className="flex gap-3 px-6 pb-6">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1 justify-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1 justify-center"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                "Record Payment"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Credit detail drawer ──────────────────────────────────────
function CreditDetail({ credit, onClose, onUpdate }) {
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-dropdown w-full max-w-lg mx-4
                      flex flex-col overflow-hidden"
        style={{ maxHeight: "min(90dvh, 700px)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {credit.buyer_name}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Credit #{credit.id} · Sale #{credit.sale_id}
            </p>
          </div>
          <button onClick={onClose} className="btn-icon">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {/* Buyer info */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Phone", value: credit.buyer_phone },
              { label: "ID Number", value: credit.buyer_id_number || "—" },
              {
                label: "Pledged Date",
                value: new Date(
                  credit.pledged_date + "T00:00:00",
                ).toLocaleDateString("en-KE", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }),
              },
              {
                label: "Status",
                value: <StatusBadge status={credit.status} />,
              },
            ].map((f) => (
              <div key={f.label} className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1">{f.label}</p>
                <p className="text-sm font-semibold text-gray-800">{f.value}</p>
              </div>
            ))}
          </div>

          {/* Amount breakdown */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 mb-1">Total</p>
              <p className="text-base font-bold text-gray-900">
                {formatKES(credit.total_amount)}
              </p>
            </div>
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 mb-1">Collected</p>
              <p className="text-base font-bold text-primary-600">
                {formatKES(credit.amount_paid)}
              </p>
            </div>
            <div className="bg-red-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 mb-1">Balance</p>
              <p className="text-base font-bold text-red-600">
                {formatKES(credit.balance)}
              </p>
            </div>
          </div>

          {credit.notes && (
            <div className="bg-yellow-50 rounded-xl p-3">
              <p className="text-xs text-gray-500 font-semibold mb-1">Notes</p>
              <p className="text-sm text-gray-700">{credit.notes}</p>
            </div>
          )}

          {/* Payment history */}
          <div>
            <p className="text-sm font-bold text-gray-900 mb-3">
              Payment History
              <span className="text-gray-400 font-normal ml-2">
                ({credit.payments.length})
              </span>
            </p>
            {credit.payments.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">
                No payments recorded yet
              </p>
            ) : (
              <div className="space-y-2">
                {credit.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3
                               bg-gray-50 rounded-xl text-sm"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {formatKES(p.amount)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {p.payment_method === "mpesa"
                          ? "M-Pesa"
                          : p.payment_method === "equity"
                            ? "Equity"
                            : "Cash"}
                        {p.transaction_ref && ` · ${p.transaction_ref}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">
                        {p.received_by_name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(p.created_at).toLocaleDateString("en-KE", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {credit.status !== "paid" && (
          <div className="px-6 py-4 border-t border-gray-100 shrink-0">
            <button
              onClick={onUpdate}
              className="btn-primary w-full justify-center"
            >
              Record Payment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Credits page ─────────────────────────────────────────
export default function Credits() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [payCredit, setPayCredit] = useState(null);
  const [viewCredit, setViewCredit] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (search) params.search = search;
    getCreditsApi(params)
      .then((r) => setCredits(r.data))
      .catch(() => toast.error("Failed to load credits."))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const summary = {
    total: credits.length,
    unpaid: credits.filter((c) => c.status === "unpaid").length,
    partial: credits.filter((c) => c.status === "partial").length,
    overdue: credits.filter((c) => c.status === "overdue").length,
    paid: credits.filter((c) => c.status === "paid").length,
    balance: credits.reduce((s, c) => s + parseFloat(c.balance), 0),
  };

  const statusTabs = [
    { id: "", label: "All", count: summary.total },
    { id: "unpaid", label: "Unpaid", count: summary.unpaid },
    { id: "partial", label: "Partial", count: summary.partial },
    { id: "overdue", label: "Overdue", count: summary.overdue },
    { id: "paid", label: "Paid", count: summary.paid },
  ];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">
              Credits
              <span className="page-count">({credits.length})</span>
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Manage outstanding credit sales and payments
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Outstanding Balance
            </p>
            <p className="text-2xl font-bold text-red-600">
              {formatKES(summary.balance)}
            </p>
            <p className="text-xs text-gray-400 mt-1">Total unpaid amount</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Overdue
            </p>
            <p
              className={`text-2xl font-bold ${summary.overdue > 0 ? "text-red-600" : "text-gray-900"}`}
            >
              {summary.overdue}
            </p>
            <p className="text-xs text-gray-400 mt-1">Past pledged date</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Partial
            </p>
            <p className="text-2xl font-bold text-blue-600">
              {summary.partial}
            </p>
            <p className="text-xs text-gray-400 mt-1">Partially paid</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Fully Paid
            </p>
            <p className="text-2xl font-bold text-primary-600">
              {summary.paid}
            </p>
            <p className="text-xs text-gray-400 mt-1">Cleared credits</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {/* Search */}
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0"
              />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by buyer name..."
              className="search-input w-56"
            />
          </div>

          {/* Status tabs */}
          <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-1 bg-white">
            {statusTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setStatusFilter(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors
                  ${
                    statusFilter === t.id
                      ? "bg-primary-500 text-white"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                {t.label}
                {t.count > 0 && (
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs
                    ${statusFilter === t.id ? "bg-white/20" : "bg-gray-100"}`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : credits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mb-3">
                <svg
                  className="w-7 h-7 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-500">
                No credits found
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Credit sales made at the POS will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Buyer</th>
                    <th className="th">Phone</th>
                    <th className="th text-center">Pledged Date</th>
                    <th className="th text-right">Total</th>
                    <th className="th text-right">Paid</th>
                    <th className="th text-right">Balance</th>
                    <th className="th text-center">Status</th>
                    <th className="th text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {credits.map((c) => (
                    <tr key={c.id} className="tr">
                      <td className="td">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {c.buyer_name}
                          </p>
                          {c.buyer_id_number && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              ID: {c.buyer_id_number}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="td text-gray-600">{c.buyer_phone}</td>
                      <td className="td text-center">
                        <span
                          className={`text-sm font-medium
                          ${c.is_overdue && c.status !== "paid" ? "text-red-600" : "text-gray-700"}`}
                        >
                          {new Date(
                            c.pledged_date + "T00:00:00",
                          ).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        {c.is_overdue && c.status !== "paid" && (
                          <p className="text-xs text-red-500 mt-0.5">Overdue</p>
                        )}
                      </td>
                      <td className="td text-right font-medium text-gray-800">
                        {formatKES(c.total_amount)}
                      </td>
                      <td className="td text-right text-primary-600 font-medium">
                        {formatKES(c.amount_paid)}
                      </td>
                      <td className="td text-right font-bold text-red-600">
                        {formatKES(c.balance)}
                      </td>
                      <td className="td text-center">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="td text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewCredit(c)}
                            className="btn-icon"
                            title="View details"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                          </button>
                          {c.status !== "paid" && (
                            <button
                              onClick={() => setPayCredit(c)}
                              className="btn-icon text-primary-500 hover:text-primary-700"
                              title="Record payment"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {payCredit && (
        <PaymentModal
          credit={payCredit}
          onClose={() => setPayCredit(null)}
          onPaid={load}
        />
      )}
      {viewCredit && (
        <CreditDetail
          credit={viewCredit}
          onClose={() => setViewCredit(null)}
          onUpdate={() => {
            setViewCredit(null);
            setPayCredit(viewCredit);
          }}
        />
      )}
    </Layout>
  );
}
