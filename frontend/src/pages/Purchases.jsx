import { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { getPurchasesApi, createPurchaseApi } from "../api/purchases.api";
import { getProductsApi } from "../api/products.api";
import { formatKES } from "../utils/formatCurrency";
import toast from "react-hot-toast";

// ─── Purchase item row inside modal ───────────────────────────
function PurchaseItemRow({ item, index, onUpdate, onRemove }) {
  return (
    <div className="grid grid-cols-12 gap-2 items-start p-3 bg-gray-50 rounded-xl">
      {/* Product + variant selector */}
      <div className="col-span-12 sm:col-span-5">
        <select
          value={item.variant_id}
          onChange={(e) =>
            onUpdate(index, { ...item, variant_id: e.target.value })
          }
          className="select-field text-sm"
        >
          <option value="">Select product / variant</option>
          {item.options?.map((opt) => (
            <option key={opt.variant_id} value={opt.variant_id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Quantity */}
      <div className="col-span-5 sm:col-span-3">
        <input
          type="number"
          min="1"
          placeholder="Qty"
          value={item.quantity}
          onChange={(e) =>
            onUpdate(index, { ...item, quantity: e.target.value })
          }
          className="input-field text-sm"
        />
      </div>

      {/* Unit cost */}
      <div className="col-span-5 sm:col-span-3">
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Unit cost"
          value={item.unit_cost}
          onChange={(e) =>
            onUpdate(index, { ...item, unit_cost: e.target.value })
          }
          className="input-field text-sm"
        />
      </div>

      {/* Remove */}
      <div className="col-span-2 sm:col-span-1 flex items-center justify-center pt-1">
        <button
          onClick={() => onRemove(index)}
          className="btn-icon text-red-400 hover:text-red-600"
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
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Subtotal */}
      {item.variant_id && item.quantity && item.unit_cost && (
        <div className="col-span-12 text-right text-xs text-gray-400 -mt-1 pr-1">
          Subtotal:{" "}
          {formatKES(parseFloat(item.quantity) * parseFloat(item.unit_cost))}
        </div>
      )}
    </div>
  );
}

// ─── New Purchase Modal ────────────────────────────────────────
function NewPurchaseModal({ onClose, onSaved }) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [allOptions, setAllOptions] = useState([]);
  const [rows, setRows] = useState([
    { variant_id: "", quantity: "", unit_cost: "", options: [] },
  ]);

  // Load all products + flatten variants into options
  useEffect(() => {
    getProductsApi()
      .then((res) => {
        const opts = [];
        res.data.forEach((product) => {
          product.variants.forEach((v) => {
            const parts = [v.size, v.color].filter(Boolean).join(" - ");
            const label = parts ? `${product.name} — ${parts}` : product.name;
            opts.push({
              variant_id: v.id,
              label,
              current_stock: v.stock_qty,
            });
          });
        });
        setAllOptions(opts);
        setRows([
          { variant_id: "", quantity: "", unit_cost: "", options: opts },
        ]);
      })
      .catch(() => toast.error("Failed to load products."));
  }, []);

  const addRow = () =>
    setRows((p) => [
      ...p,
      { variant_id: "", quantity: "", unit_cost: "", options: allOptions },
    ]);

  const updateRow = (i, val) =>
    setRows((p) =>
      p.map((r, idx) => (idx === i ? { ...val, options: allOptions } : r)),
    );

  const removeRow = (i) => setRows((p) => p.filter((_, idx) => idx !== i));

  const totalCost = rows.reduce((sum, r) => {
    const qty = parseFloat(r.quantity) || 0;
    const cost = parseFloat(r.unit_cost) || 0;
    return sum + qty * cost;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validRows = rows.filter(
      (r) => r.variant_id && r.quantity > 0 && r.unit_cost >= 0,
    );
    if (validRows.length === 0)
      return toast.error("Add at least one valid item.");

    const incomplete = rows.find(
      (r) => !r.variant_id || !r.quantity || r.unit_cost === "",
    );
    if (incomplete)
      return toast.error("Complete all item fields or remove empty rows.");

    setSaving(true);
    try {
      await createPurchaseApi({
        notes,
        items: validRows.map((r) => ({
          variant_id: parseInt(r.variant_id),
          quantity: parseInt(r.quantity),
          unit_cost: parseFloat(r.unit_cost),
        })),
      });
      toast.success("Purchase recorded. Stock updated.");
      onSaved();
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.items?.[0] ||
        err.response?.data?.detail ||
        "Failed to record purchase.";
      toast.error(typeof msg === "string" ? msg : "Failed to record purchase.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-dropdown w-full max-w-2xl mx-4
                      flex flex-col overflow-hidden"
        style={{ maxHeight: "min(92dvh, 700px)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Record Purchase
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Add stock received from supplier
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

        {/* Scrollable body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Notes{" "}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field"
                placeholder="e.g. Supplier delivery — March batch"
              />
            </div>

            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-2 px-1">
              <div className="col-span-5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Product / Variant
              </div>
              <div className="col-span-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Quantity
              </div>
              <div className="col-span-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Unit Cost (KES)
              </div>
            </div>

            {/* Item rows */}
            <div className="space-y-3">
              {rows.map((row, i) => (
                <PurchaseItemRow
                  key={i}
                  item={row}
                  index={i}
                  onUpdate={updateRow}
                  onRemove={removeRow}
                />
              ))}
            </div>

            {/* Add row */}
            <button
              type="button"
              onClick={addRow}
              className="btn-ghost text-primary-600 text-sm w-full justify-center
                         border border-dashed border-primary-300 hover:border-primary-400
                         hover:bg-primary-50 rounded-xl py-2.5"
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
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add another item
            </button>
          </div>

          {/* Fixed footer */}
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-600">
                Total Cost
              </span>
              <span className="text-xl font-bold text-gray-900">
                {formatKES(totalCost)}
              </span>
            </div>
            <div className="flex gap-3">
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
                  "Record Purchase"
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Purchase detail drawer ────────────────────────────────────
function PurchaseDetail({ purchase, onClose }) {
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-0 max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Purchase #{purchase.id}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(purchase.created_at).toLocaleString("en-KE", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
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

        <div className="p-6 space-y-4">
          {/* Meta */}
          <div className="flex items-center gap-6 text-sm">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Recorded by</p>
              <p className="font-semibold text-gray-800">
                {purchase.recorded_by_name || "—"}
              </p>
            </div>
            {purchase.notes && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Notes</p>
                <p className="font-medium text-gray-700">{purchase.notes}</p>
              </div>
            )}
          </div>

          {/* Items table */}
          <div className="overflow-hidden rounded-xl border border-gray-100">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Item</th>
                  <th className="th text-center">Qty</th>
                  <th className="th text-right">Unit Cost</th>
                  <th className="th text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {purchase.items.map((item) => (
                  <tr key={item.id} className="tr">
                    <td className="td font-medium text-gray-800">
                      {item.variant_name}
                    </td>
                    <td className="td text-center text-gray-600">
                      {item.quantity}
                    </td>
                    <td className="td text-right text-gray-600">
                      {formatKES(item.unit_cost)}
                    </td>
                    <td className="td text-right font-semibold text-gray-900">
                      {formatKES(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-sm font-semibold text-gray-600">
              Total Cost
            </span>
            <span className="text-xl font-bold text-gray-900">
              {formatKES(purchase.total_cost)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────
export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [viewPurchase, setViewPurchase] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadPurchases = useCallback(() => {
    setLoading(true);
    const params = {};
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;
    getPurchasesApi(params)
      .then((res) => setPurchases(res.data))
      .catch(() => toast.error("Failed to load purchases."))
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPurchases();
  }, [loadPurchases]);

  const totalSpend = purchases.reduce(
    (sum, p) => sum + parseFloat(p.total_cost),
    0,
  );

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">
              Purchases
              <span className="page-count">({purchases.length})</span>
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Stock received from suppliers
            </p>
          </div>
          <button onClick={() => setShowNew(true)} className="btn-primary">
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            Record Purchase
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Total Purchases
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {purchases.length}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Records in selected period
            </p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Total Spend
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {formatKES(totalSpend)}
            </p>
            <p className="text-xs text-gray-400 mt-1">Cost of stock received</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Avg per Purchase
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {purchases.length > 0
                ? formatKES(totalSpend / purchases.length)
                : formatKES(0)}
            </p>
            <p className="text-xs text-gray-400 mt-1">Average order value</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-500 font-medium">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input-field w-40"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-500 font-medium">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input-field w-40"
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className="btn-ghost text-gray-400 text-sm"
            >
              Clear
            </button>
          )}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : purchases.length === 0 ? (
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
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-500">
                No purchases yet
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Record your first stock delivery to get started.
              </p>
              <button
                onClick={() => setShowNew(true)}
                className="btn-primary mt-4"
              >
                Record Purchase
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">#</th>
                    <th className="th">Date</th>
                    <th className="th">Recorded By</th>
                    <th className="th">Notes</th>
                    <th className="th text-center">Items</th>
                    <th className="th text-right">Total Cost</th>
                    <th className="th text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((p) => (
                    <tr key={p.id} className="tr">
                      <td className="td">
                        <span className="font-mono text-xs text-gray-400">
                          #{p.id}
                        </span>
                      </td>
                      <td className="td text-gray-600">
                        {new Date(p.created_at).toLocaleDateString("en-KE", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="td font-medium text-gray-800">
                        {p.recorded_by_name || "—"}
                      </td>
                      <td className="td text-gray-500 max-w-[180px] truncate">
                        {p.notes || <span className="text-gray-300">—</span>}
                      </td>
                      <td className="td text-center">
                        <span className="badge-blue">
                          {p.items.length} item{p.items.length !== 1 ? "s" : ""}
                        </span>
                      </td>
                      <td className="td text-right font-bold text-gray-900">
                        {formatKES(p.total_cost)}
                      </td>
                      <td className="td text-center">
                        <button
                          onClick={() => setViewPurchase(p)}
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
      {showNew && (
        <NewPurchaseModal
          onClose={() => setShowNew(false)}
          onSaved={loadPurchases}
        />
      )}
      {viewPurchase && (
        <PurchaseDetail
          purchase={viewPurchase}
          onClose={() => setViewPurchase(null)}
        />
      )}
    </Layout>
  );
}
