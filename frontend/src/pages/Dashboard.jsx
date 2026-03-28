import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { getDashboardApi } from "../api/reports.api";
import { formatKES } from "../utils/formatCurrency";
import { useAuth } from "../context/useAuth";
import { getCreditSummaryApi } from "../api/sales.api";



const StatCard = ({ label, value, sub, icon, color }) => (
  <div className="stat-card flex items-start justify-between">
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        {label}
      </p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}
    >
      {icon}
    </div>
  </div>
);

const PaymentRow = ({ method, count, total }) => {
  const labels = { cash: "Cash", mpesa: "M-Pesa", equity: "Equity Till" };
  const colors = {
    cash: "bg-green-50 text-green-700",
    mpesa: "bg-blue-50 text-blue-700",
    equity: "bg-purple-50 text-purple-700",
  };
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div className="flex items-center gap-3">
        <span
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${colors[method] || "bg-gray-100 text-gray-600"}`}
        >
          {labels[method] || method}
        </span>
        <span className="text-sm text-gray-500">
          {count} transaction{count !== 1 ? "s" : ""}
        </span>
      </div>
      <span className="text-sm font-semibold text-gray-800">
        {formatKES(total)}
      </span>
    </div>
  );
};

const LowStockRow = ({ item }) => (
  <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
    <div>
      <p className="text-sm font-medium text-gray-800">{item.name}</p>
      <p className="text-xs text-gray-400 mt-0.5">
        Reorder at {item.reorder_level} units
      </p>
    </div>
    <div className="text-right">
      <span
        className={`text-sm font-bold ${item.total_stock === 0 ? "text-red-600" : "text-orange-500"}`}
      >
        {item.total_stock} left
      </span>
      {item.total_stock === 0 ? (
        <p className="badge-red text-xs mt-1">Out of stock</p>
      ) : (
        <p className="badge-orange text-xs mt-1">Low stock</p>
      )}
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creditData, setCreditData] = useState(null);

  useEffect(() => {
    getDashboardApi()
      .then((res) => setData(res.data))
      .catch(() => setError("Failed to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    getCreditSummaryApi()
      .then((r) => setCreditData(r.data))
      .catch(() => {});
  }, []);




  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="page-title">
            {greeting()}, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Here's what's happening in your shop today —{" "}
            {new Date().toLocaleDateString("en-KE", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                label="Today's Revenue"
                value={formatKES(data.today.revenue)}
                sub={`${data.today.transactions} transactions`}
                color="bg-primary-50"
                icon={
                  <svg
                    className="w-5 h-5 text-primary-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                }
              />
              <StatCard
                label="This Month"
                value={formatKES(data.this_month.revenue)}
                sub="Month to date"
                color="bg-blue-50"
                icon={
                  <svg
                    className="w-5 h-5 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                }
              />
              <StatCard
                label="Transactions Today"
                value={data.today.transactions}
                sub="Completed sales"
                color="bg-purple-50"
                icon={
                  <svg
                    className="w-5 h-5 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                }
              />
              <StatCard
                label="Low Stock Alerts"
                value={data.low_stock_count}
                sub={
                  data.low_stock_count === 0
                    ? "All stock levels ok"
                    : "Items need restocking"
                }
                color={
                  data.low_stock_count > 0 ? "bg-orange-50" : "bg-green-50"
                }
                icon={
                  <svg
                    className={`w-5 h-5 ${data.low_stock_count > 0 ? "text-orange-500" : "text-green-600"}`}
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
                }
              />
            </div>

            {/* Lower section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Payment breakdown */}
              <div className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Payment Breakdown
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Today's sales by method
                    </p>
                  </div>
                  <span className="badge-gray">
                    {data.today.transactions} total
                  </span>
                </div>

                {data.payment_breakdown.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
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
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                      />
                    </svg>
                    <p className="text-sm text-gray-400">
                      No sales recorded today
                    </p>
                  </div>
                ) : (
                  <div>
                    {data.payment_breakdown.map((p) => (
                      <PaymentRow
                        key={p.payment_method}
                        method={p.payment_method}
                        count={p.count}
                        total={p.total}
                      />
                    ))}
                    {/* Visual bars */}
                    <div className="mt-5 space-y-2.5">
                      {data.payment_breakdown.map((p) => {
                        const pct =
                          data.today.revenue > 0
                            ? Math.round((p.total / data.today.revenue) * 100)
                            : 0;
                        const barColors = {
                          cash: "bg-primary-500",
                          mpesa: "bg-blue-500",
                          equity: "bg-purple-500",
                        };
                        return (
                          <div key={p.payment_method}>
                            <div className="flex justify-between text-xs text-gray-400 mb-1">
                              <span className="capitalize">
                                {p.payment_method === "mpesa"
                                  ? "M-Pesa"
                                  : p.payment_method === "equity"
                                    ? "Equity Till"
                                    : "Cash"}
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColors[p.payment_method] || "bg-gray-400"}`}
                                style={{
                                  width: `${pct}%`,
                                  transition: "width 0.6s ease",
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Low stock alerts */}
              <div className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Stock Alerts
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Items at or below reorder level
                    </p>
                  </div>
                  {data.low_stock_count > 0 && (
                    <span className="badge-orange">
                      {data.low_stock_count} items
                    </span>
                  )}
                </div>

                {data.low_stock_count === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-3">
                      <svg
                        className="w-6 h-6 text-green-500"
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
                    </div>
                    <p className="text-sm font-semibold text-gray-700">
                      All stock levels are healthy
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      No items need restocking right now
                    </p>
                  </div>
                ) : (
                  <div className="overflow-y-auto max-h-64">
                    {data.low_stock_items.map((item) => (
                      <LowStockRow key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Credit summary */}
            {creditData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                {/* Upcoming payments */}
                <div className="card p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">
                        Upcoming Payments
                      </h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Credits due soon
                      </p>
                    </div>
                    <span className="badge-blue">
                      {formatKES(creditData.summary.total_balance)} outstanding
                    </span>
                  </div>

                  {creditData.upcoming.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center mb-2">
                        <svg
                          className="w-5 h-5 text-green-500"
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
                      </div>
                      <p className="text-sm text-gray-500 font-medium">
                        No upcoming payments
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0">
                      {creditData.upcoming.map((c) => {
                        const days = Math.ceil(
                          (new Date(c.pledged_date) - new Date()) /
                            (1000 * 60 * 60 * 24),
                        );
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between py-3
                           border-b border-gray-50 last:border-0"
                          >
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {c.buyer_name}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {c.buyer_phone}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-gray-900">
                                {formatKES(c.balance)}
                              </p>
                              <p
                                className={`text-xs mt-0.5 font-medium
                    ${days <= 2 ? "text-orange-500" : "text-gray-400"}`}
                              >
                                {days === 1
                                  ? "Tomorrow"
                                  : days === 0
                                    ? "Today"
                                    : `In ${days} days`}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Overdue payments */}
                <div className="card p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">
                        Overdue Payments
                      </h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Past pledged date
                      </p>
                    </div>
                    {creditData.overdue.length > 0 && (
                      <span className="badge-red">
                        {creditData.overdue.length} overdue
                      </span>
                    )}
                  </div>

                  {creditData.overdue.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center mb-2">
                        <svg
                          className="w-5 h-5 text-green-500"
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
                      </div>
                      <p className="text-sm text-gray-500 font-medium">
                        No overdue payments
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0 overflow-y-auto max-h-64">
                      {creditData.overdue.map((c) => {
                        const daysOverdue = Math.floor(
                          (new Date() - new Date(c.pledged_date)) /
                            (1000 * 60 * 60 * 24),
                        );
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between py-3
                           border-b border-gray-50 last:border-0"
                          >
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {c.buyer_name}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {c.buyer_phone}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-red-600">
                                {formatKES(c.balance)}
                              </p>
                              <p className="text-xs text-red-500 mt-0.5 font-medium">
                                {daysOverdue}d overdue
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
