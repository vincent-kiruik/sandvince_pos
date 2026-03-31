import { useState, useEffect, useCallback, useRef } from "react";
import Layout from "../components/Layout";
import {
  getProductsApi,
  getCategoriesApi,
  createProductApi,
  updateProductApi,
  deleteProductApi,
  createVariantApi,
  updateVariantApi,
  createCategoryApi,
  importProductsApi,
  deleteCategoryApi,
  updateCategoryApi
} from "../api/products.api";
import { formatKES } from "../utils/formatCurrency";
import toast from "react-hot-toast";

// ─── Image Upload Component ────────────────────────────────────
function ImageUpload({ value, onChange }) {
  const inputRef = useRef();
  const [preview, setPreview] = useState(
    typeof value === "string" ? value : null,
  );

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
    onChange(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
        Product Image{" "}
        <span className="text-gray-400 font-normal">(optional)</span>
      </label>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => inputRef.current.click()}
        className={`relative border-2 border-dashed rounded-xl cursor-pointer
          transition-colors duration-150 overflow-hidden
          ${preview ? "border-primary-300" : "border-gray-200 hover:border-primary-300"}`}
        style={{ height: preview ? "160px" : "100px" }}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt="Preview"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100
                            transition-opacity flex items-center justify-center"
            >
              <p className="text-white text-sm font-medium">Click to change</p>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2">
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
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-xs text-gray-400">Click or drag image here</p>
            <p className="text-xs text-gray-300">PNG, JPG up to 5MB</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />
      {preview && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPreview(null);
            onChange(null);
          }}
          className="mt-1 text-xs text-red-500 hover:text-red-700"
        >
          Remove image
        </button>
      )}
    </div>
  );
}

// ─── Import Modal ──────────────────────────────────────────────
function ImportModal({ onClose, onImported }) {
  const inputRef = useRef();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (f) => {
    if (!f) return;
    const name = f.name.toLowerCase();
    if (
      !name.endsWith(".csv") &&
      !name.endsWith(".xlsx") &&
      !name.endsWith(".xls")
    ) {
      toast.error("Only CSV and Excel files are supported.");
      return;
    }
    setFile(f);
    setResult(null);
  };

  const handleImport = async () => {
    if (!file) return toast.error("Please select a file first.");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await importProductsApi(formData);
      setResult(res.data);
      if (res.data.created > 0 || res.data.updated > 0) {
        toast.success(
          `Import complete: ${res.data.created} created, ${res.data.updated} updated.`,
        );
        onImported();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Import failed.");
    } finally {
      setLoading(false);
    }
  };

  const templateCSV = `name,category,gender,cost_price,selling_price,reorder_level,size,color,stock_qty
Men's Polo Shirt,T-Shirts,men,450,850,3,M,White,10
Men's Polo Shirt,T-Shirts,men,450,850,3,L,Black,8
King Size Blanket,Blankets,none,1200,2200,2,,,20
Women's Dress,Dresses,women,800,1500,3,S,Red,5`;

  const downloadTemplate = () => {
    const blob = new Blob([templateCSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-dropdown w-full max-w-lg mx-4
                      flex flex-col overflow-hidden"
        style={{ maxHeight: "min(90dvh, 640px)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Import Products
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Upload a CSV or Excel file to bulk import products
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
          {/* Template download */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-sm font-semibold text-blue-800 mb-1">
              Download Template First
            </p>
            <p className="text-xs text-blue-600 mb-3">
              Use our template to ensure your data is formatted correctly. Each
              row represents one product variant.
            </p>
            <button
              onClick={downloadTemplate}
              className="btn-secondary text-blue-700 border-blue-200 hover:bg-blue-50 text-xs"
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
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download CSV Template
            </button>
          </div>

          {/* Column reference */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Required Columns
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { col: "name", req: true, desc: "Product name" },
                { col: "category", req: false, desc: "Category name" },
                { col: "gender", req: false, desc: "men/women/children/none" },
                { col: "cost_price", req: false, desc: "Purchase cost" },
                { col: "selling_price", req: true, desc: "Selling price" },
                { col: "reorder_level", req: false, desc: "Default: 5" },
                { col: "size", req: false, desc: "e.g. M, 32, XL" },
                { col: "color", req: false, desc: "e.g. Black, Red" },
                { col: "stock_qty", req: false, desc: "Initial stock" },
              ].map((c) => (
                <div
                  key={c.col}
                  className="flex items-start gap-2 p-2 bg-gray-50 rounded-lg"
                >
                  <code
                    className={`text-xs px-1.5 py-0.5 rounded font-mono
                    ${c.req ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-600"}`}
                  >
                    {c.col}
                  </code>
                  <span className="text-xs text-gray-500">{c.desc}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              To add multiple variants of the same product, add multiple rows
              with the same{" "}
              <code className="bg-gray-100 px-1 rounded">name</code> but
              different size/color values.
            </p>
          </div>

          {/* File drop zone */}
          <div
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => inputRef.current.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
              transition-colors duration-150
              ${
                dragOver
                  ? "border-primary-400 bg-primary-50"
                  : file
                    ? "border-primary-300 bg-primary-50/50"
                    : "border-gray-200 hover:border-primary-300"
              }`}
          >
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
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
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  {file.name}
                </p>
                <p className="text-xs text-gray-400">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setResult(null);
                  }}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <svg
                  className="w-10 h-10 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-sm font-medium text-gray-600">
                  Drop your file here or click to browse
                </p>
                <p className="text-xs text-gray-400">
                  CSV, XLSX, XLS supported
                </p>
              </div>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {/* Results */}
          {result && (
            <div
              className={`rounded-xl p-4 border
              ${
                result.errors?.length > 0
                  ? "bg-yellow-50 border-yellow-200"
                  : "bg-green-50 border-green-200"
              }`}
            >
              <p className="text-sm font-bold text-gray-900 mb-2">
                Import Results
              </p>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="text-center">
                  <p className="text-xl font-bold text-primary-600">
                    {result.created}
                  </p>
                  <p className="text-xs text-gray-500">Created</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-blue-600">
                    {result.updated}
                  </p>
                  <p className="text-xs text-gray-500">Updated</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-red-600">
                    {result.errors?.length || 0}
                  </p>
                  <p className="text-xs text-gray-500">Errors</p>
                </div>
              </div>
              {result.errors?.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {result.errors.map((e, i) => (
                    <p key={i} className="text-xs text-red-600">
                      Row {e.row}: {e.error}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 shrink-0">
          <button
            onClick={onClose}
            className="btn-secondary flex-1 justify-center"
          >
            {result ? "Close" : "Cancel"}
          </button>
          {!result && (
            <button
              onClick={handleImport}
              disabled={!file || loading}
              className="btn-primary flex-1 justify-center"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Importing...
                </>
              ) : (
                "Import Products"
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Category Manager Modal ────────────────────────────────────
// ─── UPDATED Category Modal with Edit & Delete ─────────────────
function CategoryModal({ onClose, onUpdated }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // For Add/Edit form
  const [name, setName] = useState("");
  const [type, setType] = useState("home_textiles");
  const [editingId, setEditingId] = useState(null);   // null = adding new

  const loadCategories = () => {
    getCategoriesApi()
      .then((r) => setCategories(r.data))
      .catch(() => toast.error("Failed to load categories."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Reset form when opening for new category
  const resetForm = () => {
    setName("");
    setType("home_textiles");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Category name is required.");

    setSaving(true);
    try {
      if (editingId) {
        // Update existing category
        await updateCategoryApi(editingId, { name: name.trim(), type });
        toast.success("Category updated successfully.");
      } else {
        // Create new category
        await createCategoryApi({ name: name.trim(), type });
        toast.success("Category added successfully.");
      }

      resetForm();
      loadCategories();
      onUpdated && onUpdated();
    } catch (err) {
      toast.error(err.response?.data?.name?.[0] || "Operation failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category) => {
    setName(category.name);
    setType(category.type);
    setEditingId(category.id);
  };

  const handleDelete = async (id, categoryName) => {
    if (!window.confirm(`Delete category "${categoryName}"?`)) return;

    try {
      await deleteCategoryApi(id);
      toast.success("Category deleted.");
      loadCategories();
      onUpdated && onUpdated();
    // eslint-disable-next-line no-unused-vars
    } catch (err) {
      toast.error("Failed to delete category.");
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box p-0 max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Manage Categories
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {editingId ? "Editing Category" : "Add & Manage Categories"}
            </p>
          </div>
          <button onClick={onClose} className="btn-icon">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Add / Edit Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 border-b border-gray-100 space-y-4">
          <p className="text-sm font-semibold text-gray-700">
            {editingId ? "Edit Category" : "Add New Category"}
          </p>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
            placeholder="e.g. Curtains, Vitambaa..."
            autoFocus
            required
          />

          <div className="grid grid-cols-2 gap-2">
            {[
              { value: "clothing_footwear", label: "Clothing & Footwear" },
              { value: "home_textiles", label: "Home Textiles" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setType(opt.value)}
                className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-colors
                  ${type === opt.value ? "border-primary-400 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-600 hover:border-gray-300"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1"
            >
              {saving ? "Saving..." : editingId ? "Update Category" : "Add Category"}
            </button>
          </div>
        </form>

        {/* Categories List */}
        <div className="px-6 py-4 max-h-80 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Existing Categories ({categories.length})
          </p>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-xl group"
                >
                  <div>
                    <span className="font-medium text-gray-800">{cat.name}</span>
                    <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                      cat.type === "clothing_footwear" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                    }`}>
                      {cat.type === "clothing_footwear" ? "Variants" : "Single Stock"}
                    </span>
                  </div>

                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleEdit(cat)}
                      className="btn-icon text-blue-600 hover:text-blue-700"
                      title="Edit"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="btn-icon text-red-500 hover:text-red-600"
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100">
          <button onClick={onClose} className="btn-secondary w-full">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Variant row ───────────────────────────────────────────────
function VariantRow({ variant, onChange, onRemove, isHomeTex }) {
  return (
    <div className="flex items-end gap-2 p-3 bg-gray-50 rounded-xl">
      {!isHomeTex && (
        <>
          <div className="flex-1">
            <label className="block text-xs text-gray-400 mb-1">Size</label>
            <input
              type="text"
              className="input-field"
              placeholder="M, XL, 32..."
              value={variant.size || ""}
              onChange={(e) => onChange({ ...variant, size: e.target.value })}
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-gray-400 mb-1">Color</label>
            <input
              type="text"
              className="input-field"
              placeholder="Black, Red..."
              value={variant.color || ""}
              onChange={(e) => onChange({ ...variant, color: e.target.value })}
            />
          </div>
        </>
      )}
      <div className={isHomeTex ? "w-full" : "w-24"}>
        <label className="block text-xs text-gray-400 mb-1">Stock</label>
        <input
          type="number"
          min="0"
          className="input-field"
          placeholder="0"
          value={variant.stock_qty}
          onChange={(e) =>
            onChange({ ...variant, stock_qty: parseInt(e.target.value) || 0 })
          }
        />
      </div>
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

// ─── Product Modal ─────────────────────────────────────────────
// ─── FIXED Product Modal ─────────────────────────────────────
function ProductModal({ product, categories, onClose, onSaved }) {
  const isEdit = !!product;

  const [form, setForm] = useState({
    name: product?.name || "",
    category: product?.category?.toString() || "",
    gender: product?.gender || "none",
    cost_price: product?.cost_price || "",
    selling_price: product?.selling_price || "",
    reorder_level: product?.reorder_level || 5,
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(product?.image_url || null);

  const [variants, setVariants] = useState(() => {
    if (product?.variants?.length > 0) {
      return product.variants.map((v) => ({ ...v, _existing: true }));
    }
    return [{ size: "", color: "", stock_qty: 0 }];
  });

  const [isHomeTextiles, setIsHomeTextiles] = useState(false);
  const [saving, setSaving] = useState(false);

  // Update home textiles flag when category changes
  useEffect(() => {
    if (form.category && categories.length > 0) {
      const selectedCat = categories.find(
        (c) => c.id === parseInt(form.category),
      );
      setIsHomeTextiles(selectedCat?.type === "home_textiles");
    } else {
      setIsHomeTextiles(false);
    }
  }, [form.category, categories]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (file) => {
    setImageFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const addVariant = () =>
    setVariants((prev) => [...prev, { size: "", color: "", stock_qty: 0 }]);
  const updateVariant = (index, val) =>
    setVariants((prev) => prev.map((v, i) => (i === index ? val : v)));
  const removeVariant = (index) =>
    setVariants((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) return toast.error("Product name is required.");
    if (!form.category) return toast.error("Please select a category.");
    if (!form.selling_price) return toast.error("Selling price is required.");

    setSaving(true);

    try {
      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== "" && value !== null) formData.append(key, value);
      });

      formData.set("category", parseInt(form.category));
      if (form.cost_price)
        formData.set("cost_price", parseFloat(form.cost_price));
      formData.set("selling_price", parseFloat(form.selling_price));

      if (imageFile instanceof File) {
        formData.append("image", imageFile);
      }

      if (!isEdit) {
        const res = await createProductApi(formData);
        const productId = res.data.id;

        if (!isHomeTextiles) {
          for (const v of variants) {
            await createVariantApi(productId, {
              size: v.size || null,
              color: v.color || null,
              stock_qty: v.stock_qty,
            });
          }
        }
        toast.success("Product added successfully.");
      } else {
        // ✅ Changed to PUT (since your backend allows PUT)
        await updateProductApi(product.id, formData);

        for (const v of variants) {
          if (v._existing && v.id) {
            await updateVariantApi(product.id, v.id, {
              size: v.size || null,
              color: v.color || null,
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
        toast.success("Product updated successfully.");
      }

      onSaved();
      onClose();
    } catch (err) {
      console.error("Error:", err.response?.data);
      toast.error(
        JSON.stringify(err.response?.data?.detail || err.response?.data) ||
          "Failed to save product.",
      );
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
        className="bg-white rounded-2xl shadow-dropdown w-full max-w-lg mx-4 flex flex-col overflow-hidden"
        style={{ maxHeight: "min(92dvh, 760px)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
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

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
            <ImageUpload value={imagePreview} onChange={handleImageChange} />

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

            {/* Prices & Reorder */}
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
                  Selling Price <span className="text-red-500">*</span>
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
              />
            </div>

            {/* Variants Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700">
                  {isHomeTextiles ? "Stock Quantity" : "Variants"}
                </label>
                {!isHomeTextiles && (
                  <button
                    type="button"
                    onClick={addVariant}
                    className="btn-ghost text-primary-600 text-xs"
                  >
                    + Add variant
                  </button>
                )}
              </div>

              {isHomeTextiles ? (
                <input
                  type="number"
                  min="0"
                  className="input-field"
                  placeholder="Initial stock quantity"
                  value={variants[0]?.stock_qty || 0}
                  onChange={(e) =>
                    setVariants([{ stock_qty: parseInt(e.target.value) || 0 }])
                  }
                />
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2 px-1 text-xs font-semibold text-gray-400">
                    <span>SIZE</span>
                    <span>COLOR</span>
                    <span>STOCK</span>
                  </div>
                  {variants.map((v, i) => (
                    <VariantRow
                      key={i}
                      variant={v}
                      isHomeTex={false}
                      onChange={(val) => updateVariant(i, val)}
                      onRemove={() => removeVariant(i)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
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
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Modal ──────────────────────────────────────────────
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
      toast.error("Failed to deactivate.");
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

// ─── Variants Drawer ───────────────────────────────────────────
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
                <th className="th">Size</th>
                <th className="th">Color</th>
                <th className="th">SKU</th>
                <th className="th text-right">Stock</th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((v) => (
                <tr key={v.id} className="tr">
                  <td className="td">{v.size || "—"}</td>
                  <td className="td">{v.color || "—"}</td>
                  <td className="td text-xs text-gray-400">{v.sku || "—"}</td>
                  <td className="td text-right font-semibold">
                    <span
                      className={
                        v.stock_qty === 0
                          ? "text-red-500"
                          : v.is_low_stock
                            ? "text-orange-500"
                            : "text-gray-800"
                      }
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

// ─── Stock badge ───────────────────────────────────────────────
function StockBadge({ product }) {
  if (product.total_stock === 0)
    return <span className="badge-red">Out of stock</span>;
  if (product.is_low_stock)
    return <span className="badge-orange">Low stock</span>;
  return <span className="badge-green">In stock</span>;
}

// ─── Main Inventory page ───────────────────────────────────────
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
  const [showCategories, setShowCategories] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (filterCat) params.category = filterCat;
    if (filterStock) params.low_stock = "true";
    if (filterGender) params.gender = filterGender;
    getProductsApi(params)
      .then((r) => setProducts(r.data))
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
        {/* Header */}
        <div className="flex flex-col gap-3">
          <div>
            <h1 className="page-title">
              Inventory
              <span className="page-count">({products.length} products)</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="btn-secondary"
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
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              Import
            </button>
            <button
              onClick={() => setShowCategories(true)}
              className="btn-secondary"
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
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-5 5a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 10V5a2 2 0 012-2z"
                />
              </svg>
              Categories
            </button>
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
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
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
              placeholder="Search products..."
              className="search-input w-56"
            />
          </div>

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
                Add a product or import from CSV/Excel.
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
                        <div className="flex items-center gap-3">
                          {/* Product image thumbnail */}
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <svg
                                  className="w-5 h-5 text-gray-300"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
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
      {showCategories && (
        <CategoryModal
          onClose={() => setShowCategories(false)}
          onUpdated={() => {
            getCategoriesApi().then((r) => setCategories(r.data));
          }}
        />
      )}

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onImported={loadProducts}
        />
      )}
    </Layout>
  );
}
