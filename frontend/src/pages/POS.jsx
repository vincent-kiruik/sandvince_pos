import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { getProductsApi, getCategoriesApi } from "../api/products.api";
import { createSaleApi } from "../api/sales.api";
import { useCart } from "../context/useCart";
import { formatKES } from "../utils/formatCurrency";
import { printReceipt } from "../utils/printReceipt";
import toast from "react-hot-toast";


// ─── Category tabs ─────────────────────────────────────────────
function CategoryTabs({ categories, active, onChange }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <button
        onClick={() => onChange("")}
        className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors
          ${
            !active
              ? "bg-primary-500 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
      >
        All
      </button>
      {categories.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors
            ${
              active === c.id
                ? "bg-primary-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
// ─── Image Preview Modal ───────────────────────────────────────
// ─── Image Preview Modal (Stable Version) ─────────────────────
function ImagePreviewModal({ imageUrl, onClose }) {
  return (
    <div 
      className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="relative max-w-4xl w-full max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute -top-12 right-4 text-white text-4xl hover:text-gray-300 transition-colors"
        >
          ✕
        </button>
        <img
          src={imageUrl}
          alt="Product Preview"
          className="w-full h-auto max-h-[85vh] object-contain rounded-2xl shadow-2xl"
        />
      </div>
    </div>
  );
}

// ─── FIXED ProductCard ───────────────────────────────────────
// ─── Product Card with Image ───────────────────────────────────
function ProductCard({ product, onSelectVariant }) {
  const isOut = product.total_stock === 0;

  return (
    <div
      onClick={() => !isOut && onSelectVariant(product)}
      className={`card p-3 transition-all duration-150 select-none group
        ${isOut ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:shadow-md active:scale-[0.98]"}`}
    >
      {/* Product Image */}
      <div className="relative w-full h-36 bg-gray-100 rounded-xl overflow-hidden mb-3">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16V4a2 2 0 00-2-2H6a2 2 0 00-2 2v12z"
              />
            </svg>
          </div>
        )}

        {/* Stock Indicator */}
        {isOut ? (
          <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Out of Stock
          </div>
        ) : product.total_stock <= 5 && (
          <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Low Stock
          </div>
        )}
      </div>

      {/* Product Info */}
      <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-tight">
        {product.name}
      </p>

      <p className="text-xs text-gray-500 mt-1">{product.category_name}</p>

      <div className="flex items-center justify-between mt-3">
        <span className="text-base font-bold text-primary-600">
          {formatKES(product.selling_price)}
        </span>

        <span className="text-xs text-gray-400">
          {product.total_stock} left
        </span>
      </div>
    </div>
  );
}
// ─── Variant picker modal ──────────────────────────────────────
function VariantPicker({ product, onSelect, onClose }) {
  const hasVariants = product.variants.some((v) => v.size || v.color);
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-0 max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              {product.name}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {hasVariants ? "Select a variant" : "Confirm to add to cart"}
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
        <div className="p-5 space-y-2 max-h-80 overflow-y-auto">
          {product.variants.map((v) => {
            const label =
              [v.size, v.color].filter(Boolean).join(" — ") || "Default";
            const isOut = v.stock_qty === 0;
            return (
              <button
                key={v.id}
                disabled={isOut}
                onClick={() => {
                  onSelect(v);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl border text-sm transition-all
                  ${
                    isOut
                      ? "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                      : "border-gray-200 hover:border-primary-400 hover:bg-primary-50 cursor-pointer"
                  }`}
              >
                <span className="font-medium text-gray-800">{label}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400">
                    {v.stock_qty} in stock
                  </span>
                  {isOut ? (
                    <span className="badge-red">Out</span>
                  ) : (
                    <span className="badge-green">Available</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Cart item row ─────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
function getPriceRange(item) {
  const cost = item.cost_price || 0;
  const min = item.min_price || 0;
  const selling = item.selling_price || 0;

  const marginMin = cost * 1.4; // 40% margin
  const finalMin = Math.max(min, marginMin);

  return {
    min: finalMin,
    max: selling,
  };
}

//Cart Row

function CartRow({ item, onUpdateQty, onRemove }) {
  const minPrice = parseFloat(item.min_price) * 1.4;
  const maxPrice = parseFloat(item.selling_price);

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate">
          {item.product_name}
        </p>
        {item.variant_name && (
          <p className="text-xs text-gray-400 mt-0.5">{item.variant_name}</p>
        )}

        {/* Price range — info only */}
        <p className="text-xs text-gray-400 mt-1">
          Price range:{" "}
          <span className="text-gray-600 font-medium">
            {formatKES(minPrice)}
          </span>{" "}
          —{" "}
          <span className="text-gray-600 font-medium">
            {formatKES(maxPrice)}
          </span>
        </p>

        {/* Quantity controls */}
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={() => onUpdateQty(item.variant_id, item.quantity - 1)}
            disabled={item.quantity <= 1}
            className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold disabled:opacity-40"
          >
            −
          </button>
          <span className="w-6 text-center text-sm font-semibold">
            {item.quantity}
          </span>
          <button
            onClick={() => onUpdateQty(item.variant_id, item.quantity + 1)}
            disabled={item.quantity >= item.max_stock}
            className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold disabled:opacity-40"
          >
            +
          </button>
          <span className="text-xs text-gray-400 ml-1">
            of {item.max_stock}
          </span>
        </div>
      </div>

      {/* Remove */}
      <button
        onClick={() => onRemove(item.variant_id)}
        className="mt-1 w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center text-gray-300 hover:text-red-500"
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
            strokeWidth={2.5}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}


// ─── Cart panel (shared between desktop sidebar & mobile drawer) ─
function CartPanel({ onCheckout, onClose, isMobile }) {
  // eslint-disable-next-line no-unused-vars
  const { items, removeItem, updateQty, clearCart, total } = useCart();

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-gray-600"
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
          <h2 className="text-base font-bold text-gray-900">Cart</h2>
          {items.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-primary-500 text-white text-xs font-bold flex items-center justify-center">
              {items.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-red-400 hover:text-red-600 font-medium"
            >
              Clear all
            </button>
          )}
          {isMobile && (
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
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-500">Cart is empty</p>
            <p className="text-xs text-gray-400 mt-1">
              Click a product to add it
            </p>
          </div>
        ) : (
          items.map((item) => (
            <CartRow
              key={item.variant_id}
              item={item}
              onUpdateQty={updateQty}
              onRemove={removeItem}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-5 py-5 border-t border-gray-100 space-y-4">
        {items.length > 0 && (
          <div className="space-y-1.5">
            {items.map((item) => (
              <div
                key={item.variant_id}
                className="flex justify-between text-xs text-gray-400"
              >
                <span className="truncate max-w-[180px]">
                  {item.product_name}
                  {item.variant_name && ` (${item.variant_name})`} ×
                  {item.quantity}
                </span>
                <span>{formatKES(item.unit_price * item.quantity)}</span>
              </div>
            ))}
          </div>
        )}
       {/*} <div className="flex items-center justify-between py-3 border-t border-gray-100">
          <span className="text-base font-bold text-gray-900">Total</span>
          <span className="text-xl font-bold text-primary-600">
            {formatKES(total)}
          </span>
        </div>*/}
        <button
          onClick={onCheckout}
          disabled={items.length === 0}
          className="btn-primary w-full justify-center py-3 text-base"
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
          Check Out {/*{items.length > 0 ? formatKES(total) : ""}*/}
        </button>
      </div>
    </div>
  );
}


// ─── Checkout modal ────────────────────────────────────────────
function CheckoutModal({ total, items, onClose, onSuccess }) {
  const [method, setMethod] = useState("cash");
  const [tendered, setTendered] = useState("");
  const [ref, setRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);

  const [agreedPrices, setAgreedPrices] = useState(() =>
    Object.fromEntries(items.map((i) => [i.variant_id, i.unit_price])),
  );
  const [creditInfo, setCreditInfo] = useState({
    buyer_name: "",
    buyer_phone: "",
    buyer_id_number: "",
    pledged_date: "",
    notes: "",
  });

  const getConstraints = (item) => ({
    minAllowed: parseFloat(item.min_price) * 1.4,
    maxAllowed: parseFloat(item.selling_price),
  });

  const agreedTotal = items.reduce((sum, i) => {
    const price = parseFloat(agreedPrices[i.variant_id]) || 0;
    return sum + price * i.quantity;
  }, 0);

  const pricesValid = items.every((i) => {
    const price = parseFloat(agreedPrices[i.variant_id]);
    const { minAllowed, maxAllowed } = getConstraints(i);
    return !isNaN(price) && price >= minAllowed && price <= maxAllowed;
  });

  useEffect(() => {
    if (method === "cash" && pricesValid) {
      setTendered(agreedTotal.toFixed(2));
    }
  }, [agreedTotal, method, pricesValid]);

  const handleAgreedPrice = (variantId, value) =>
    setAgreedPrices((prev) => ({ ...prev, [variantId]: value }));

  const change =
    method === "cash" && tendered ? parseFloat(tendered) - agreedTotal : null;

  const handleCheckout = async () => {
    if (!pricesValid) return toast.error("Fix agreed prices before charging.");
    if (method === "cash") {
      if (!tendered) return toast.error("Enter amount tendered.");
      if (parseFloat(tendered) < agreedTotal)
        return toast.error(
          `Amount is less than total (${formatKES(agreedTotal)}).`,
        );
    }
    if ((method === "mpesa" || method === "equity") && !ref.trim())
      return toast.error("Enter transaction reference.");
    if (method === "credit") {
      if (!creditInfo.buyer_name.trim())
        return toast.error("Buyer name is required.");
      if (!creditInfo.buyer_phone.trim())
        return toast.error("Phone number is required.");
      if (!creditInfo.pledged_date)
        return toast.error("Pledged payment date is required.");
    }

    setLoading(true);
    try {
      const payload = {
        payment_method: method,
        items: items.map((i) => ({
          variant_id: i.variant_id,
          quantity: i.quantity,
          unit_price: parseFloat(agreedPrices[i.variant_id]),
        })),
      };
      if (method === "credit") payload.credit_info = creditInfo;
      if (method === "cash") payload.amount_tendered = parseFloat(tendered);
      else payload.transaction_ref = ref.trim();

      const res = await createSaleApi(payload);
      toast.success("Sale completed!");
      onSuccess(res.data);
    } catch (err) {
      const msg =
        err.response?.data?.stock_error ||
        err.response?.data?.non_field_errors?.[0] ||
        "Checkout failed.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const methods = [
    { id: "cash", label: "Cash", icon: "💵" },
    { id: "mpesa", label: "M-Pesa", icon: "📱" },
    { id: "equity", label: "Equity Till", icon: "🏦" },
    { id: "credit", label: "Credit", icon: "📋" },
  ];

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/*
        flex flex-col keeps header + footer fixed,
        only the middle section scrolls.
        w-full max-w-md + max-h via CSS ensures it
        rises above the keyboard on mobile.
      */}
      <div
        className="bg-white rounded-2xl shadow-dropdown w-full max-w-md mx-4
                      flex flex-col overflow-hidden"
        style={{ maxHeight: "min(90dvh, 680px)" }}
      >
        {/* ── Fixed header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-bold text-gray-900">Checkout</h2>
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

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {/* Total */}
          <div className="bg-primary-50 rounded-xl p-4 text-center">
            <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-1">
              Total Amount
            </p>
            <p className="text-3xl font-bold text-primary-700">
              {formatKES(agreedTotal)}
            </p>
            {agreedTotal !== total && (
              <p className="text-xs text-gray-400 mt-1">
                Listed: {formatKES(total)}
              </p>
            )}
          </div>

          {/* Agreed prices */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">
              Agreed Prices
            </p>
            <div className="space-y-3">
              {items.map((item) => {
                const { minAllowed, maxAllowed } = getConstraints(item);
                const val = agreedPrices[item.variant_id];
                const price = parseFloat(val);
                const tooLow = !isNaN(price) && price < minAllowed;
                const tooHigh = !isNaN(price) && price > maxAllowed;
                const hasError = tooLow || tooHigh;

                return (
                  <div key={item.variant_id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm text-gray-700 font-medium truncate min-w-0 flex-1">
                        {item.product_name}
                        {item.variant_name && (
                          <span className="text-gray-400 font-normal">
                            {" "}
                            ({item.variant_name})
                          </span>
                        )}
                        <span className="text-gray-400 font-normal">
                          {" "}
                          ×{item.quantity}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1 border rounded-lg px-2 py-1 w-36 shrink-0
                        ${hasError ? "border-red-400 bg-red-50" : "border-gray-200 bg-white"}`}
                      >
                        <span className="text-xs text-gray-400">KES</span>
                        <input
                          type="number"
                          value={val}
                          step="0.01"
                          min={minAllowed}
                          max={maxAllowed}
                          onChange={(e) =>
                            handleAgreedPrice(item.variant_id, e.target.value)
                          }
                          className="w-full text-sm font-bold text-gray-900 bg-transparent outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end text-xs">
                      {tooLow && (
                        <span className="text-red-500">
                          Min: {formatKES(minAllowed)}
                        </span>
                      )}
                      {tooHigh && (
                        <span className="text-red-500">
                          Max: {formatKES(maxAllowed)}
                        </span>
                      )}
                      {!hasError && (
                        <span className="text-gray-400">
                          {formatKES(minAllowed)} – {formatKES(maxAllowed)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment method */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">
              Payment Method
            </p>
            <div className="grid grid-cols-3 gap-2">
              {methods.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.id === "credit") {
                      setShowCreditModal(true);
                      return;
                    }

                    setMethod(m.id);
                    setRef("");

                    if (m.id === "cash" && pricesValid) {
                      setTendered(agreedTotal.toFixed(2));
                    }
                  }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border
                    text-sm font-semibold transition-all
                    ${
                      method === m.id
                        ? "border-primary-400 bg-primary-50 text-primary-700"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                >
                  <span className="text-xl">{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cash fields */}
          {method === "cash" && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Amount Tendered (KES)
                </label>
                <input
                  type="number"
                  min={agreedTotal}
                  value={tendered}
                  onChange={(e) => setTendered(e.target.value)}
                  className="input-field text-lg font-bold"
                  placeholder="0.00"
                />
              </div>
              {change !== null && change >= 0 && (
                <div className="flex items-center justify-between bg-green-50 rounded-xl px-4 py-3">
                  <span className="text-sm font-semibold text-green-700">
                    Change
                  </span>
                  <span className="text-lg font-bold text-green-700">
                    {formatKES(change)}
                  </span>
                </div>
              )}
              {change !== null && change < 0 && (
                <div className="flex items-center justify-between bg-red-50 rounded-xl px-4 py-3">
                  <span className="text-sm font-semibold text-red-600">
                    Insufficient
                  </span>
                  <span className="text-sm font-bold text-red-600">
                    {formatKES(Math.abs(change))} short
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Mobile money */}
          {(method === "mpesa" || method === "equity") && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {method === "mpesa"
                  ? "M-Pesa Transaction Code"
                  : "Equity Confirmation Code"}
              </label>
              <input
                type="text"
                value={ref}
                onChange={(e) => setRef(e.target.value.toUpperCase())}
                className="input-field font-mono tracking-widest"
                placeholder={
                  method === "mpesa" ? "e.g. QHJ7KL9234" : "e.g. EQ20240312001"
                }
              />
            </div>
          )}
        </div>

        {/* ── Fixed footer — always visible ── */}
        <div className="px-6 py-4 border-t border-gray-100 bg-white shrink-0 space-y-2">
          {!pricesValid && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <span className="text-red-500 text-sm">⚠️</span>
              <p className="text-xs text-red-600 font-medium">
                Prices must be between cost +40% and the listed RRP.
              </p>
            </div>
          )}
          <button
            onClick={handleCheckout}
            disabled={loading || !pricesValid}
            className="btn-primary w-full justify-center py-3 text-base
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              `Complete Sale — ${formatKES(agreedTotal)}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

//----credit modal---
function CreditModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({
    buyer_name: "",
    buyer_phone: "",
    buyer_id_number: "",
    pledged_date: "",
    notes: "",
  });

  const handleSubmit = () => {
    if (!form.buyer_name.trim()) return toast.error("Buyer name is required.");
    if (!form.buyer_phone.trim())
      return toast.error("Phone number is required.");
    if (!form.pledged_date) return toast.error("Pledged date is required.");

    onSubmit(form); // 🔥 send data back
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
        <h2 className="text-lg font-bold mb-4">Credit Sale</h2>

        <input
          type="text"
          placeholder="Buyer Name"
          className="input-field mb-2"
          value={form.buyer_name}
          onChange={(e) =>
            setForm((p) => ({ ...p, buyer_name: e.target.value }))
          }
        />

        <input
          type="text"
          placeholder="Phone"
          className="input-field mb-2"
          value={form.buyer_phone}
          onChange={(e) =>
            setForm((p) => ({ ...p, buyer_phone: e.target.value }))
          }
        />

        <input
          type="date"
          className="input-field mb-2"
          value={form.pledged_date}
          onChange={(e) =>
            setForm((p) => ({ ...p, pledged_date: e.target.value }))
          }
        />

        <button onClick={handleSubmit} className="btn-primary w-full mt-3">
          Complete Credit Sale
        </button>
      </div>
    </div>
  );
}


// ─── Receipt modal ─────────────────────────────────────────────
function ReceiptModal({ sale, onNewSale }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box p-0 max-w-sm">
        <div className="p-6 text-center border-b border-gray-100">
          <div className="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg
              className="w-7 h-7 text-green-500"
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
          <h3 className="text-lg font-bold text-gray-900">Sale Complete!</h3>
          <p className="text-sm text-gray-400 mt-1">Receipt #{sale.id}</p>
        </div>
        <div className="p-5 space-y-2">
          {sale.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-600">
                {item.variant_name}
                <span className="text-gray-400 ml-1">×{item.quantity}</span>
              </span>
              <span className="font-semibold">{formatKES(item.subtotal)}</span>
            </div>
          ))}
          <div className="border-t border-gray-100 pt-3 flex justify-between">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-bold text-gray-900">
              {formatKES(sale.total_amount)}
            </span>
          </div>
          {sale.payment_method === "cash" && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>Change</span>
              <span>{formatKES(sale.change_given)}</span>
            </div>
          )}
          {sale.transaction_ref && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>Ref</span>
              <span className="font-mono">{sale.transaction_ref}</span>
            </div>
          )}
        </div>
        <div className="flex gap-3 px-5 pb-5">
          <button
            onClick={() => printReceipt(sale)}
            className="btn-secondary flex-1 justify-center"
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
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Print
          </button>
          <button
            onClick={onNewSale}
            className="btn-primary flex-1 justify-center"
          >
            New Sale
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main POS ──────────────────────────────────────────────────
export default function POS() {
  const { items, addItem, clearCart, total } = useCart();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [variantProduct, setVariantProduct] = useState(null);
  const [showCreditModal,setShowCreditModal] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    getCategoriesApi().then((r) => setCategories(r.data));
  }, []);

  useEffect(() => {
    Promise.resolve().then(()=>setLoading(true));
    const params = {};
    if (search) params.search = search;
    if (activeCategory) params.category = activeCategory;
    getProductsApi(params)
      .then((r) => setProducts(r.data))
      .catch(() => toast.error("Failed to load products."))
      .finally(() => setLoading(false));
  }, [search, activeCategory]);

  const handleProductClick = (product) => {
    const available = product.variants.filter((v) => v.stock_qty > 0);
    if (available.length === 0) return;
    if (available.length === 1 && !available[0].size && !available[0].color) {
      addItem(available[0], product);
      toast.success(`${product.name} added`, { duration: 1200 });
    } else {
      setVariantProduct(product);
    }
  };

  const handleVariantSelect = (variant) => {
    addItem(variant, variantProduct);
    toast.success("Added to cart", { duration: 1200 });
  };

  const handleSaleComplete = (sale) => {
    clearCart();
    setShowCheckout(false);
    setCartOpen(false);
    setCompletedSale(sale);
  };

  const openCheckout = () => {
    setCartOpen(false);
    setShowCheckout(true);
  };

  const handleCheckoutWithCredit = async (creditData) => {
    if (!pricesValid) return toast.error("Fix agreed prices before charging.");

    setLoading(true);

    try {
      const payload = {
        payment_method: "credit",
        credit_info: creditData,
        items: items.map((i) => ({
          variant_id: i.variant_id,
          quantity: i.quantity,
          unit_price: parseFloat(agreedPrices[i.variant_id]),
        })),
      };

      const res = await createSaleApi(payload);
      toast.success("Credit sale recorded!");
      onSuccess(res.data);
    } catch (err) {
      toast.error("Checkout failed.");
    } finally {
      setLoading(false);
    }
  };


  return (
    <Layout>
      <div className="flex h-[calc(100svh-56px)] lg:h-screen overflow-hidden relative">
        {/* ── Product browser ── */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <div className="p-4 border-b border-gray-100 bg-white space-y-3">
            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative flex-1">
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

              {/* Mobile cart button */}
              <button
                onClick={() => setCartOpen(true)}
                className="lg:hidden relative btn-icon bg-white border border-gray-200 p-2.5"
              >
                <svg
                  className="w-5 h-5 text-gray-600"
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
                {items.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-primary-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {items.length}
                  </span>
                )}
              </button>
            </div>

            <CategoryTabs
              categories={categories}
              active={activeCategory}
              onChange={setActiveCategory}
            />
          </div>

          {/* Grid */}
          <div className="flex-1 overflow-y-auto p-4 pb-6">
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48">
                <p className="text-sm text-gray-400">No products found</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {products.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onSelectVariant={handleProductClick}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Desktop cart sidebar ── */}
        <div className="hidden lg:flex w-80 xl:w-96 flex-col border-l border-gray-100 shrink-0">
          <CartPanel
            onCheckout={() => setShowCheckout(true)}
            isMobile={false}
          />
        </div>

        {/* ── Mobile cart drawer ── */}
        {cartOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
            {/* Overlay */}
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setCartOpen(false)}
            />
            {/* Drawer */}
            <div
              className="relative z-50 bg-white rounded-t-2xl shadow-xl flex flex-col"
              style={{ maxHeight: "85svh" }}
            >
              <CartPanel
                onCheckout={openCheckout}
                onClose={() => setCartOpen(false)}
                isMobile
              />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {variantProduct && (
        <VariantPicker
          product={variantProduct}
          onSelect={handleVariantSelect}
          onClose={() => setVariantProduct(null)}
        />
      )}
      {showCheckout && (
        <CheckoutModal
          total={total}
          items={items}
          onClose={() => setShowCheckout(false)}
          onSuccess={handleSaleComplete}
        />
      )}
      {completedSale && (
        <ReceiptModal
          sale={completedSale}
          onNewSale={() => setCompletedSale(null)}
        />
      )}
      {showCreditModal && (
        <CreditModal
          onClose={() => setShowCreditModal(false)}
          onSubmit={(creditData) => {
            setShowCreditModal(false);
            setMethod("credit");
            handleCheckoutWithCredit(creditData);
          }}
        />
      )}
    </Layout>
  );
}
