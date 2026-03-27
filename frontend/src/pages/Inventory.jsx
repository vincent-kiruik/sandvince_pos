import { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import {
  getProductsApi,
  getCategoriesApi,
  createProductApi,
  updateProductApi,
  deleteProductApi,
  createVariantApi,
  updateVariantApi,
  // eslint-disable-next-line no-unused-vars
  deleteVariantApi,
} from "../api/products.api";
import { formatKES } from "../utils/formatCurrency";
import toast from "react-hot-toast";

// ─── Search bar ───────────────────────────────────────────────
function SearchBar({ value, onChange }) {
  return (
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
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search products..."
        className="search-input w-64"
      />
    </div>
  );
}

// ─── Stock badge ──────────────────────────────────────────────
function StockBadge({ product }) {
  if (product.total_stock === 0)
    return <span className="badge-red">Out of stock</span>;
  if (product.is_low_stock)
    return <span className="badge-orange">Low stock</span>;
  return <span className="badge-green">In stock</span>;
}

// ─── Variant row inside modal ─────────────────────────────────
function VariantRow({ variant, onChange, onRemove, isHomeTex }) {
  return (
    <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
      {!isHomeTex && (
        <>
          <input
            className="input-field flex-1"
            placeholder="Size (S, M, L…)"
            value={variant.size || ""}
            onChange={(e) => onChange({ ...variant, size: e.target.value })}
          />
          <input
            className="input-field flex-1"
            placeholder="Color"
            value={variant.color || ""}
            onChange={(e) => onChange({ ...variant, color: e.target.value })}
          />
        </>
      )}
      <input
        className="input-field w-24"
        type="number"
        min="0"
        placeholder="Stock"
        value={variant.stock_qty}
        onChange={(e) =>
          onChange({ ...variant, stock_qty: parseInt(e.target.value) || 0 })
        }
      />
      {!isHomeTex && (
        <button
          onClick={onRemove}
          className="btn-icon text-red-400 hover:text-red-600 shrink-0"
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
      )}
    </div>
  );
}

// ─── Add / Edit Product Modal ─────────────────────────────────
function ProductModal({ product, categories, onClose, onSaved }) {
  const isEdit = !!product;
  const isHomeTex = (catId, cats) => {
    const cat = cats.find((c) => c.id === parseInt(catId));
    return cat?.type === "home_textiles";
  };

  const [form, setForm] = useState({
    name: product?.name || "",
    category: product?.category || "",
    gender: product?.gender || "none",
    cost_price: product?.cost_price || "",
    selling_price: product?.selling_price || "",
    reorder_level: product?.reorder_level || 5,
  });
  const [variants, setVariants] = useState(
    product?.variants?.length
      ? product.variants.map((v) => ({ ...v, _existing: true }))
      : [{ size: "", color: "", stock_qty: 0 }],
  );
  const [saving, setSaving] = useState(false);

  const homeTextiles = isHomeTex(form.category, categories);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const addVariant = () =>
    setVariants((p) => [...p, { size: "", color: "", stock_qty: 0 }]);

  const updateVariant = (i, val) =>
    setVariants((p) => p.map((v, idx) => (idx === i ? val : v)));

  const removeVariant = (i) =>
    setVariants((p) => p.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Product name is required.");
    if (!form.category) return toast.error("Please select a category.");
    if (!form.selling_price) return toast.error("Selling price is required.");

    setSaving(true);
    try {
      if (isEdit) {
        await updateProductApi(product.id, form);

        // Handle variants for edit
        for (const v of variants) {
          if (v._existing && v.id) {
            await updateVariantApi(product.id, v.id, {
              size: v.size,
              color: v.color,
              stock_qty: v.stock_qty,
            });
          } else if (!v._existing) {
            await createVariantApi(product.id, {
              size: v.size || null,
              color: v.color || null,
              stock_qty: v.stock_qty,
            });
          }
        }
        toast.success("Product updated.");
      } else {
        const payload = {
          ...form,
          variants: homeTextiles
            ? []
            : variants.map((v) => ({
                size: v.size || null,
                color: v.color || null,
                stock_qty: v.stock_qty,
              })),
        };
        await createProductApi(payload);
        toast.success("Product added.");
      }
      onSaved();
      onClose();
    } catch (err) {
      const msg = err.response?.data;
      toast.error(typeof msg === "string" ? msg : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900">
            {isEdit ? "Edit Product" : "Add New Product"}
          </h2>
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

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g. Men's Polo Shirt"
              />
            </div>

            {/* Category + Gender */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="select-field"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Gender
                </label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="select-field"
                >
                  <option value="none">N/A</option>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="children">Children</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
            </div>

            {/* Prices */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Cost Price (KES)
                </label>
                <input
                  name="cost_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost_price}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Selling Price (KES) <span className="text-red-500">*</span>
                </label>
                <input
                  name="selling_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.selling_price}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Reorder level */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Reorder Level
              </label>
              <input
                name="reorder_level"
                type="number"
                min="0"
                value={form.reorder_level}
                onChange={handleChange}
                className="input-field"
                placeholder="5"
              />
              <p className="text-xs text-gray-400 mt-1">
                Alert will trigger when stock falls to this level.
              </p>
            </div>

            {/* Variants */}
            {!isEdit && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-gray-700">
                    {homeTextiles
                      ? "Stock Quantity"
                      : "Variants (Size / Color)"}
                  </label>
                  {!homeTextiles && (
                    <button
                      type="button"
                      onClick={addVariant}
                      className="btn-ghost text-primary-600 text-xs"
                    >
                      + Add variant
                    </button>
                  )}
                </div>

                {homeTextiles ? (
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    placeholder="Initial stock quantity"
                    value={variants[0]?.stock_qty || 0}
                    onChange={(e) =>
                      setVariants([
                        { stock_qty: parseInt(e.target.value) || 0 },
                      ])
                    }
                  />
                ) : (
                  <div className="space-y-2">
                    {!homeTextiles && (
                      <div className="grid grid-cols-3 gap-2 px-3">
                        <span className="text-xs font-semibold text-gray-400">
                          SIZE
                        </span>
                        <span className="text-xs font-semibold text-gray-400">
                          COLOR
                        </span>
                        <span className="text-xs font-semibold text-gray-400">
                          STOCK
                        </span>
                      </div>
                    )}
                    {variants.map((v, i) => (
                      <VariantRow
                        key={i}
                        variant={v}
                        isHomeTex={homeTextiles}
                        onChange={(val) => updateVariant(i, val)}
                        onRemove={() => removeVariant(i)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Add Product"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete confirm modal ─────────────────────────────────────
function DeleteModal({ product, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteProductApi(product.id);
      toast.success("Product deactivated.");
      onDeleted();
      onClose();
    } catch {
      toast.error("Failed to deactivate product.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-6 max-w-sm">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center shrink-0">
            <svg
              className="w-5 h-5 text-red-500"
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
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Deactivate Product
            </h3>
            <p className="text-sm text-gray-500 mt-0.5">
              This will hide{" "}
              <span className="font-semibold">{product.name}</span> from the
              system.
            </p>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="btn-danger"
          >
            {loading ? "Deactivating..." : "Deactivate"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Variants drawer ──────────────────────────────────────────
function VariantsDrawer({ product, onClose }) {
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-0 max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {product.name}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {product.variants.length} variant
              {product.variants.length !== 1 ? "s" : ""}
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
        <div className="p-6">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th rounded-l-lg">Size</th>
                <th className="th">Color</th>
                <th className="th">SKU</th>
                <th className="th rounded-r-lg text-right">Stock</th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((v) => (
                <tr key={v.id} className="tr">
                  <td className="td">{v.size || "—"}</td>
                  <td className="td">{v.color || "—"}</td>
                  <td className="td text-xs text-gray-400">{v.sku || "—"}</td>
                  <td className="td text-right">
                    <span
                      className={`font-semibold ${v.stock_qty === 0 ? "text-red-500" : v.is_low_stock ? "text-orange-500" : "text-gray-800"}`}
                    >
                      {v.stock_qty}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between text-sm">
            <span className="text-gray-500">Total stock</span>
            <span className="font-bold text-gray-900">
              {product.total_stock} units
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────
export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterStock, setFilterStock] = useState("");
  const [filterGender, setFilterGender] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [viewVariants, setViewVariants] = useState(null);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (filterCat) params.category = filterCat;
    if (filterStock) params.low_stock = "true";
    if (filterGender) params.gender = filterGender;
    getProductsApi(params)
      .then((res) => setProducts(res.data))
      .catch(() => toast.error("Failed to load products."))
      .finally(() => setLoading(false));
  }, [search, filterCat, filterStock, filterGender]);

  useEffect(() => {
    getCategoriesApi().then((r) => setCategories(r.data));
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProducts();
  }, [loadProducts]);

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">
              Inventory
              <span className="page-count">({products.length} products)</span>
            </h1>
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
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
            Add Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <SearchBar value={search} onChange={setSearch} />

          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="select-field w-40"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={filterGender}
            onChange={(e) => setFilterGender(e.target.value)}
            className="select-field w-36"
          >
            <option value="">All Genders</option>
            <option value="men">Men</option>
            <option value="women">Women</option>
            <option value="children">Children</option>
            <option value="unisex">Unisex</option>
            <option value="none">N/A</option>
          </select>

          <button
            onClick={() => setFilterStock((p) => (p === "true" ? "" : "true"))}
            className={filterStock ? "btn-primary" : "btn-secondary"}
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
            Low Stock
          </button>

          {(search || filterCat || filterStock || filterGender) && (
            <button
              onClick={() => {
                setSearch("");
                setFilterCat("");
                setFilterStock("");
                setFilterGender("");
              }}
              className="btn-ghost text-gray-400 text-sm"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <svg
                className="w-12 h-12 text-gray-200 mb-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <p className="text-sm font-semibold text-gray-500">
                No products found
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Try adjusting your filters or add a new product.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Item</th>
                    <th className="th">Category</th>
                    <th className="th">Gender</th>
                    <th className="th text-right">Cost</th>
                    <th className="th text-right">Price</th>
                    <th className="th text-center">Stock</th>
                    <th className="th text-center">Status</th>
                    <th className="th text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="tr">
                      <td className="td">
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">
                            {p.name}
                          </p>
                          <button
                            onClick={() => setViewVariants(p)}
                            className="text-xs text-primary-600 hover:underline mt-0.5"
                          >
                            {p.variants.length} variant
                            {p.variants.length !== 1 ? "s" : ""}
                          </button>
                        </div>
                      </td>
                      <td className="td">
                        <span className="badge-gray">{p.category_name}</span>
                      </td>
                      <td className="td capitalize text-gray-500">
                        {p.gender === "none" ? "—" : p.gender}
                      </td>
                      <td className="td text-right text-gray-500">
                        {formatKES(p.cost_price)}
                      </td>
                      <td className="td text-right font-semibold text-gray-900">
                        {formatKES(p.selling_price)}
                      </td>
                      <td className="td text-center font-semibold text-gray-800">
                        {p.total_stock}
                      </td>
                      <td className="td text-center">
                        <StockBadge product={p} />
                      </td>
                      <td className="td text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setEditProduct(p)}
                            className="btn-icon"
                            title="Edit"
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
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteProduct(p)}
                            className="btn-icon text-red-400 hover:text-red-600"
                            title="Deactivate"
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
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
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
      {showAdd && (
        <ProductModal
          product={null}
          categories={categories}
          onClose={() => setShowAdd(false)}
          onSaved={loadProducts}
        />
      )}
      {editProduct && (
        <ProductModal
          product={editProduct}
          categories={categories}
          onClose={() => setEditProduct(null)}
          onSaved={loadProducts}
        />
      )}
      {deleteProduct && (
        <DeleteModal
          product={deleteProduct}
          onClose={() => setDeleteProduct(null)}
          onDeleted={loadProducts}
        />
      )}
      {viewVariants && (
        <VariantsDrawer
          product={viewVariants}
          onClose={() => setViewVariants(null)}
        />
      )}
    </Layout>
  );
}
