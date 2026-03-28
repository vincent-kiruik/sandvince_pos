/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import {
  getDashboardApi,
  getSalesReportApi,
  getStockReportApi,
  getTopProductsApi,
  getProfitReportApi,
} from "../api/reports.api";
import { formatKES, formatNumber } from "../utils/formatCurrency";
import toast from "react-hot-toast";
import { getCreditsApi } from "../api/sales.api";

// ─── Helpers ───────────────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
  // eslint-disable-next-line no-unused-vars
  color = "bg-gray-50",
  textColor = "text-gray-900",
}) {
  return (
    <div className="stat-card">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        {label}
      </p>
      <p className={`text-2xl font-bold ${textColor}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <svg
        className="w-10 h-10 text-gray-200 mb-3"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Tab: Sales Report ─────────────────────────────────────────
function SalesTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("daily");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = { period };
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;
    getSalesReportApi(params)
      .then((r) => setData(r.data))
      .catch(() => toast.error("Failed to load sales report."))
      .finally(() => setLoading(false));
  }, [period, dateFrom, dateTo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const paymentLabels = {
    cash: "Cash",
    mpesa: "M-Pesa",
    equity: "Equity Till",
  };
  const paymentColors = {
    cash: "bg-primary-500",
    mpesa: "bg-blue-500",
    equity: "bg-purple-500",
  };

  const maxRevenue = data?.report?.length
    ? Math.max(...data.report.map((r) => r.revenue))
    : 1;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          {["daily", "monthly"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 text-sm font-medium transition-colors capitalize
                ${
                  period === p
                    ? "bg-primary-500 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="input-field w-38"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="input-field w-38"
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

      {loading ? (
        <Spinner />
      ) : !data ? null : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Revenue"
              value={formatKES(data.grand_total)}
              sub="Selected period"
            />
            <StatCard
              label="Transactions"
              value={formatNumber(
                data.report.reduce((s, r) => s + r.transactions, 0),
              )}
              sub="Completed sales"
            />
            <StatCard
              label="Cash Sales"
              value={formatKES(
                data.payment_totals.find((p) => p.payment_method === "cash")
                  ?.total || 0,
              )}
              sub={`${data.payment_totals.find((p) => p.payment_method === "cash")?.count || 0} transactions`}
            />
            <StatCard
              label="Mobile Money"
              value={formatKES(
                data.payment_totals
                  .filter((p) => p.payment_method !== "cash")
                  .reduce((s, p) => s + parseFloat(p.total), 0),
              )}
              sub="M-Pesa + Equity"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue chart */}
            <div className="lg:col-span-2 card p-6">
              <SectionHeader
                title={`${period === "daily" ? "Daily" : "Monthly"} Revenue`}
                subtitle="Bar height represents revenue"
              />
              {data.report.length === 0 ? (
                <EmptyState message="No sales in this period" />
              ) : (
                <div className="overflow-x-auto">
                  <div className="flex items-end gap-2 h-48 min-w-max px-1">
                    {data.report.map((row, i) => {
                      const pct =
                        maxRevenue > 0
                          ? Math.max(4, (row.revenue / maxRevenue) * 100)
                          : 4;
                      const label =
                        period === "daily"
                          ? new Date(row.period).toLocaleDateString("en-KE", {
                              month: "short",
                              day: "numeric",
                            })
                          : new Date(row.period).toLocaleDateString("en-KE", {
                              month: "short",
                              year: "2-digit",
                            });
                      return (
                        <div
                          key={i}
                          className="flex flex-col items-center gap-1 group"
                          style={{ minWidth: "44px" }}
                        >
                          {/* Tooltip */}
                          <div
                            className="opacity-0 group-hover:opacity-100 transition-opacity
                                          bg-gray-900 text-white text-xs rounded-lg px-2 py-1
                                          whitespace-nowrap pointer-events-none mb-1"
                          >
                            {formatKES(row.revenue)}
                            <br />
                            <span className="text-gray-400">
                              {row.transactions} sales
                            </span>
                          </div>
                          <div
                            className="w-8 bg-primary-400 hover:bg-primary-500 rounded-t-md
                                       transition-all duration-300 cursor-default"
                            style={{ height: `${pct}%` }}
                          />
                          <span
                            className="text-xs text-gray-400 rotate-45 origin-left
                                           whitespace-nowrap mt-1 block"
                          >
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Payment breakdown */}
            <div className="card p-6">
              <SectionHeader
                title="By Payment Method"
                subtitle="Revenue split"
              />
              {data.payment_totals.length === 0 ? (
                <EmptyState message="No payment data" />
              ) : (
                <div className="space-y-4">
                  {data.payment_totals.map((p) => {
                    const pct =
                      data.grand_total > 0
                        ? Math.round((p.total / data.grand_total) * 100)
                        : 0;
                    return (
                      <div key={p.payment_method}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">
                            {paymentLabels[p.payment_method] ||
                              p.payment_method}
                          </span>
                          <span className="text-gray-500">{pct}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500
                              ${paymentColors[p.payment_method] || "bg-gray-400"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-gray-400 mt-1">
                          <span>{p.count} transactions</span>
                          <span>{formatKES(p.total)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Daily table */}
          <div className="card overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <SectionHeader
                title={`${period === "daily" ? "Daily" : "Monthly"} Breakdown`}
                subtitle="All periods in selected range"
              />
            </div>
            {data.report.length === 0 ? (
              <EmptyState message="No data for selected period" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Period</th>
                      <th className="th text-center">Transactions</th>
                      <th className="th text-right">Revenue</th>
                      <th className="th text-right">Avg per Sale</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.report.map((row, i) => (
                      <tr key={i} className="tr">
                        <td className="td font-medium text-gray-800">
                          {period === "daily"
                            ? new Date(row.period).toLocaleDateString("en-KE", {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : new Date(row.period).toLocaleDateString("en-KE", {
                                month: "long",
                                year: "numeric",
                              })}
                        </td>
                        <td className="td text-center text-gray-600">
                          {row.transactions}
                        </td>
                        <td className="td text-right font-semibold text-gray-900">
                          {formatKES(row.revenue)}
                        </td>
                        <td className="td text-right text-gray-500">
                          {formatKES(
                            row.transactions > 0
                              ? row.revenue / row.transactions
                              : 0,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50">
                      <td className="td font-bold text-gray-900">Total</td>
                      <td className="td text-center font-bold text-gray-900">
                        {data.report.reduce((s, r) => s + r.transactions, 0)}
                      </td>
                      <td className="td text-right font-bold text-primary-600">
                        {formatKES(data.grand_total)}
                      </td>
                      <td className="td" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Profit Report ────────────────────────────────────────
function ProfitTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;
    getProfitReportApi(params)
      .then((r) => setData(r.data))
      .catch(() => toast.error("Failed to load profit report."))
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      {/* Date filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="input-field w-38"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="input-field w-38"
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

      {loading ? (
        <Spinner />
      ) : !data ? null : (
        <>
          {/* Profit cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Revenue"
              value={formatKES(data.total_revenue)}
              sub="From completed sales"
            />
            <StatCard
              label="Cost of Goods"
              value={formatKES(data.total_cost)}
              sub="Cost price of items sold"
              textColor="text-red-600"
            />
            <StatCard
              label="Gross Profit"
              value={formatKES(data.gross_profit)}
              sub="Revenue minus cost"
              textColor={
                data.gross_profit >= 0 ? "text-primary-600" : "text-red-600"
              }
            />
            <StatCard
              label="Profit Margin"
              value={`${data.profit_margin}%`}
              sub="Gross profit / revenue"
              textColor={
                data.profit_margin >= 30
                  ? "text-primary-600"
                  : "text-orange-500"
              }
            />
          </div>

          {/* Visual profit breakdown */}
          <div className="card p-6">
            <SectionHeader
              title="Revenue vs Cost Breakdown"
              subtitle="Visual representation of gross profit"
            />
            <div className="space-y-4 mt-4">
              {/* Revenue bar */}
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">Revenue</span>
                  <span className="font-bold text-gray-900">
                    {formatKES(data.total_revenue)}
                  </span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-400 rounded-full w-full" />
                </div>
              </div>

              {/* Cost bar */}
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">
                    Cost of Goods
                  </span>
                  <span className="font-bold text-red-600">
                    {formatKES(data.total_cost)}
                  </span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-400 rounded-full transition-all duration-500"
                    style={{
                      width:
                        data.total_revenue > 0
                          ? `${(data.total_cost / data.total_revenue) * 100}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>

              {/* Profit bar */}
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">
                    Gross Profit
                  </span>
                  <span
                    className={`font-bold ${data.gross_profit >= 0 ? "text-primary-600" : "text-red-600"}`}
                  >
                    {formatKES(data.gross_profit)}
                  </span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500
                      ${data.gross_profit >= 0 ? "bg-primary-500" : "bg-red-500"}`}
                    style={{
                      width:
                        data.total_revenue > 0
                          ? `${Math.abs(data.profit_margin)}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Margin indicator */}
            <div
              className={`mt-6 rounded-xl p-4 flex items-center gap-4
              ${
                data.profit_margin >= 30
                  ? "bg-green-50 border border-green-100"
                  : data.profit_margin >= 15
                    ? "bg-yellow-50 border border-yellow-100"
                    : "bg-red-50 border border-red-100"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0
                ${
                  data.profit_margin >= 30
                    ? "bg-green-100"
                    : data.profit_margin >= 15
                      ? "bg-yellow-100"
                      : "bg-red-100"
                }`}
              >
                {data.profit_margin >= 30 ? (
                  <svg
                    className="w-5 h-5 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5 text-yellow-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                )}
              </div>
              <div>
                <p
                  className={`text-sm font-bold
                  ${
                    data.profit_margin >= 30
                      ? "text-green-700"
                      : data.profit_margin >= 15
                        ? "text-yellow-700"
                        : "text-red-700"
                  }`}
                >
                  {data.profit_margin >= 30
                    ? "Healthy margin"
                    : data.profit_margin >= 15
                      ? "Moderate margin — consider optimising costs"
                      : "Low margin — review pricing or supplier costs"}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Your gross profit margin is{" "}
                  <strong>{data.profit_margin}%</strong>. Retail target is
                  typically 30%+.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Stock Report ─────────────────────────────────────────
function StockTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (lowOnly) params.low_stock = "true";
    getStockReportApi(params)
      .then((r) => setData(r.data))
      .catch(() => toast.error("Failed to load stock report."))
      .finally(() => setLoading(false));
  }, [lowOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered =
    data?.products?.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase()),
    ) || [];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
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
            placeholder="Search products..."
            className="search-input"
          />
        </div>
        <button
          onClick={() => setLowOnly((p) => !p)}
          className={lowOnly ? "btn-primary" : "btn-secondary"}
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          Low Stock Only
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : !data ? null : (
        <>
          {/* Valuation cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Products"
              value={data.total_products}
              sub="Active products"
            />
            <StatCard
              label="Stock Cost Value"
              value={formatKES(data.total_stock_cost_value)}
              sub="At cost price"
              textColor="text-red-600"
            />
            <StatCard
              label="Stock Retail Value"
              value={formatKES(data.total_stock_selling_value)}
              sub="At selling price"
              textColor="text-primary-600"
            />
            <StatCard
              label="Potential Profit"
              value={formatKES(data.potential_profit)}
              sub="If all stock sold"
              textColor="text-primary-700"
            />
          </div>

          {/* Products table */}
          <div className="card overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <SectionHeader
                title="Stock Valuation"
                subtitle={`${filtered.length} products`}
              />
            </div>
            {filtered.length === 0 ? (
              <EmptyState message="No products match your filters" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Product</th>
                      <th className="th">Category</th>
                      <th className="th text-center">Stock</th>
                      <th className="th text-center">Status</th>
                      <th className="th text-right">Cost Price</th>
                      <th className="th text-right">Selling Price</th>
                      <th className="th text-right">Cost Value</th>
                      <th className="th text-right">Retail Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => (
                      <tr key={p.id} className="tr">
                        <td className="td">
                          <p className="font-semibold text-gray-900">
                            {p.name}
                          </p>
                          {p.gender !== "none" && (
                            <p className="text-xs text-gray-400 capitalize mt-0.5">
                              {p.gender}
                            </p>
                          )}
                        </td>
                        <td className="td">
                          <span className="badge-gray">{p.category}</span>
                        </td>
                        <td className="td text-center font-semibold text-gray-800">
                          {p.total_stock}
                        </td>
                        <td className="td text-center">
                          {p.total_stock === 0 ? (
                            <span className="badge-red">Out of stock</span>
                          ) : p.is_low_stock ? (
                            <span className="badge-orange">Low stock</span>
                          ) : (
                            <span className="badge-green">In stock</span>
                          )}
                        </td>
                        <td className="td text-right text-gray-500">
                          {formatKES(p.cost_price)}
                        </td>
                        <td className="td text-right font-medium text-gray-800">
                          {formatKES(p.selling_price)}
                        </td>
                        <td className="td text-right text-red-600 font-medium">
                          {formatKES(p.stock_cost_value)}
                        </td>
                        <td className="td text-right text-primary-600 font-bold">
                          {formatKES(p.stock_selling_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50">
                      <td className="td font-bold text-gray-900" colSpan={6}>
                        Total
                      </td>
                      <td className="td text-right font-bold text-red-600">
                        {formatKES(data.total_stock_cost_value)}
                      </td>
                      <td className="td text-right font-bold text-primary-600">
                        {formatKES(data.total_stock_selling_value)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Top Products ─────────────────────────────────────────
function TopProductsTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [limit, setLimit] = useState(10);

  const load = useCallback(() => {
    setLoading(true);
    const params = { limit };
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;
    getTopProductsApi(params)
      .then((r) => setData(r.data))
      .catch(() => toast.error("Failed to load top products."))
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const maxQty = data?.top_products?.length
    ? Math.max(...data.top_products.map((p) => p.total_qty))
    : 1;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="input-field w-38"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="input-field w-38"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">Show top</label>
          <select
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="select-field w-20"
          >
            {[5, 10, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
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

      {loading ? (
        <Spinner />
      ) : !data ? null : (
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <SectionHeader
              title="Top Selling Products"
              subtitle="Ranked by units sold"
            />
          </div>

          {data.top_products.length === 0 ? (
            <EmptyState message="No sales data in this period" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th w-8">#</th>
                    <th className="th">Product</th>
                    <th className="th text-center">Units Sold</th>
                    <th className="th">Sales Volume</th>
                    <th className="th text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.top_products.map((p, i) => {
                    const barPct =
                      maxQty > 0
                        ? Math.max(4, (p.total_qty / maxQty) * 100)
                        : 4;
                    return (
                      <tr key={p.product_id} className="tr">
                        <td className="td">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center
                            text-xs font-bold
                            ${
                              i === 0
                                ? "bg-yellow-100 text-yellow-700"
                                : i === 1
                                  ? "bg-gray-100 text-gray-600"
                                  : i === 2
                                    ? "bg-orange-50 text-orange-600"
                                    : "bg-gray-50 text-gray-400"
                            }`}
                          >
                            {i + 1}
                          </span>
                        </td>
                        <td className="td font-semibold text-gray-900">
                          {p.product_name}
                        </td>
                        <td className="td text-center font-bold text-gray-800">
                          {formatNumber(p.total_qty)}
                        </td>
                        <td className="td w-48">
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-400 rounded-full transition-all duration-500"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="td text-right font-bold text-primary-600">
                          {formatKES(p.total_revenue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
function CreditsTab() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (statusFilter) params.status = statusFilter;
    getCreditsApi(params)
      .then((r) => setCredits(r.data))
      .catch(() => toast.error("Failed to load credits."))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const totalCredit = credits.reduce(
    (s, c) => s + parseFloat(c.total_amount),
    0,
  );
  const totalCollected = credits.reduce(
    (s, c) => s + parseFloat(c.amount_paid),
    0,
  );
  const totalBalance = credits.reduce((s, c) => s + parseFloat(c.balance), 0);

  const statuses = [
    { id: "", label: "All" },
    { id: "unpaid", label: "Unpaid" },
    { id: "partial", label: "Partial" },
    { id: "overdue", label: "Overdue" },
    { id: "paid", label: "Paid" },
  ];

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Creditors"
          value={credits.length}
          sub="All time"
        />
        <StatCard
          label="Total Credit"
          value={formatKES(totalCredit)}
          sub="Amount extended"
        />
        <StatCard
          label="Total Collected"
          value={formatKES(totalCollected)}
          sub="Amount received"
          textColor="text-primary-600"
        />
        <StatCard
          label="Outstanding"
          value={formatKES(totalBalance)}
          sub="Still owed"
          textColor="text-red-600"
        />
      </div>

      {/* Status filter */}
      <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-1 bg-white w-fit">
        {statuses.map((s) => (
          <button
            key={s.id}
            onClick={() => setStatusFilter(s.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors
              ${
                statusFilter === s.id
                  ? "bg-primary-500 text-white"
                  : "text-gray-500 hover:text-gray-700"
              }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Creditors table */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <SectionHeader
            title="Creditors List"
            subtitle="All credit sales with payment status"
          />
        </div>
        {loading ? (
          <Spinner />
        ) : credits.length === 0 ? (
          <EmptyState message="No credit records found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Buyer</th>
                  <th className="th">Phone</th>
                  <th className="th text-center">Sale Date</th>
                  <th className="th text-center">Pledged Date</th>
                  <th className="th text-right">Total</th>
                  <th className="th text-right">Paid</th>
                  <th className="th text-right">Balance</th>
                  <th className="th text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {credits.map((c) => (
                  <tr key={c.id} className="tr">
                    <td className="td">
                      <p className="font-semibold text-gray-900">
                        {c.buyer_name}
                      </p>
                      {c.buyer_id_number && (
                        <p className="text-xs text-gray-400">
                          ID: {c.buyer_id_number}
                        </p>
                      )}
                    </td>
                    <td className="td text-gray-600">{c.buyer_phone}</td>
                    <td className="td text-center text-gray-500">
                      {new Date(c.created_at).toLocaleDateString("en-KE", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="td text-center">
                      <span
                        className={`text-sm font-medium
                        ${
                          c.is_overdue && c.status !== "paid"
                            ? "text-red-600"
                            : "text-gray-700"
                        }`}
                      >
                        {new Date(
                          c.pledged_date + "T00:00:00",
                        ).toLocaleDateString("en-KE", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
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
                      <span
                        className={
                          {
                            unpaid: "badge-yellow",
                            partial: "badge-blue",
                            paid: "badge-green",
                            overdue: "badge-red",
                          }[c.status] || "badge-gray"
                        }
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50">
                  <td className="td font-bold text-gray-900" colSpan={4}>
                    Total
                  </td>
                  <td className="td text-right font-bold text-gray-900">
                    {formatKES(totalCredit)}
                  </td>
                  <td className="td text-right font-bold text-primary-600">
                    {formatKES(totalCollected)}
                  </td>
                  <td className="td text-right font-bold text-red-600">
                    {formatKES(totalBalance)}
                  </td>
                  <td className="td" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Reports page ─────────────────────────────────────────
export default function Reports() {
  const [activeTab, setActiveTab] = useState("sales");
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    getDashboardApi()
      .then((r) => setSummary(r.data))
      .catch(() => {});
  }, []);

  const tabs = [
    { id: "sales", label: "Sales", icon: "📈" },
    { id: "profit", label: "Profit", icon: "💰" },
    { id: "stock", label: "Stock", icon: "📦" },
    { id: "products", label: "Top Products", icon: "🏆" },
    { id: "credits", label: "Credits", icon: "📋" },
  ];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="page-title">Reports</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Analytics and insights for your shop
          </p>
        </div>

        {/* Quick summary strip */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="stat-card">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Today's Revenue
              </p>
              <p className="text-xl font-bold text-gray-900">
                {formatKES(summary.today.revenue)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {summary.today.transactions} transactions
              </p>
            </div>
            <div className="stat-card">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                This Month
              </p>
              <p className="text-xl font-bold text-gray-900">
                {formatKES(summary.this_month.revenue)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Month to date</p>
            </div>
            <div className="stat-card">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Low Stock
              </p>
              <p
                className={`text-xl font-bold
                ${summary.low_stock_count > 0 ? "text-orange-500" : "text-primary-600"}`}
              >
                {summary.low_stock_count} items
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Need restocking</p>
            </div>
            <div className="stat-card">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Today's Date
              </p>
              <p className="text-xl font-bold text-gray-900">
                {new Date().toLocaleDateString("en-KE", {
                  day: "numeric",
                  month: "short",
                })}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date().toLocaleDateString("en-KE", { weekday: "long" })}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 border-b border-gray-200 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold
                border-b-2 whitespace-nowrap transition-colors
                ${
                  activeTab === tab.id
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "sales" && <SalesTab />}
        {activeTab === "profit" && <ProfitTab />}
        {activeTab === "stock" && <StockTab />}
        {activeTab === "products" && <TopProductsTab />}
        {activeTab === "credits" && <CreditsTab />}
      </div>
    </Layout>
  );
}
