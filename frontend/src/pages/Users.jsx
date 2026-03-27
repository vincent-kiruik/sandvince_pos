/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { getUsersApi, createUserApi, updateUserApi } from "../api/users.api";
import toast from "react-hot-toast";
import { useAuth } from "../context/useAuth";

// ─── Role badge ────────────────────────────────────────────────
function RoleBadge({ role }) {
  const styles = {
    admin: "bg-purple-50 text-purple-700",
    manager: "bg-blue-50 text-blue-700",
    cashier: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md
      text-xs font-semibold capitalize ${styles[role] || "bg-gray-100 text-gray-600"}`}
    >
      {role}
    </span>
  );
}

// ─── User form modal ───────────────────────────────────────────
function UserModal({ user, onClose, onSaved }) {
  const isEdit = !!user;
  const [form, setForm] = useState({
    username: user?.name || "",
    email: user?.email || "",
    password: "",
    role: user?.role || "cashier",
    is_active: user?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username.trim()) return toast.error("Name is required.");
    if (!form.email.trim()) return toast.error("Email is required.");
    if (!isEdit && !form.password) return toast.error("Password is required.");
    if (!isEdit && form.password.length < 6)
      return toast.error("Password must be at least 6 characters.");

    setSaving(true);
    try {
      if (isEdit) {
        const payload = {
          username: form.username,
          email: form.email,
          role: form.role,
          is_active: form.is_active,
        };
        await updateUserApi(user.id, payload);
        toast.success("User updated.");
      } else {
        await createUserApi({
          username: form.username,
          email: form.email,
          password: form.password,
          role: form.role,
        });
        toast.success("User created.");
      }
      onSaved();
      onClose();
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data?.email?.[0] ||
        data?.username?.[0] ||
        data?.password?.[0] ||
        data?.detail ||
        "Failed to save user.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box p-0 max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {isEdit ? "Edit User" : "Add New User"}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {isEdit
                ? "Update user details and role"
                : "Create a new system user"}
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

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g. Jane Wanjiku"
                autoFocus
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                className="input-field"
                placeholder="jane@example.com"
              />
            </div>

            {/* Password — new users only */}
            {!isEdit && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPass ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange}
                    className="input-field pr-10"
                    placeholder="Min. 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400
                               hover:text-gray-600"
                  >
                    {showPass ? (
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
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                        />
                      </svg>
                    ) : (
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
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Role */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Role <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    value: "cashier",
                    label: "Cashier",
                    desc: "POS only",
                    icon: "🧾",
                  },
                  {
                    value: "manager",
                    label: "Manager",
                    desc: "No user mgmt",
                    icon: "📊",
                  },
                  {
                    value: "admin",
                    label: "Admin",
                    desc: "Full access",
                    icon: "🔑",
                  },
                ].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, role: r.value }))}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl border
                      text-sm transition-all
                      ${
                        form.role === r.value
                          ? "border-primary-400 bg-primary-50 text-primary-700"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                  >
                    <span className="text-xl">{r.icon}</span>
                    <span className="font-semibold text-xs">{r.label}</span>
                    <span className="text-xs text-gray-400">{r.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Active toggle — edit only */}
            {isEdit && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="text-sm font-semibold text-gray-700">
                    Account Status
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Deactivating prevents this user from logging in
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={form.is_active}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div
                    className="w-11 h-6 bg-gray-200 peer-focus:ring-2
                    peer-focus:ring-primary-400 rounded-full peer
                    peer-checked:after:translate-x-full peer-checked:after:border-white
                    after:content-[''] after:absolute after:top-[2px] after:left-[2px]
                    after:bg-white after:rounded-full after:h-5 after:w-5
                    after:transition-all peer-checked:bg-primary-500"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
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
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Create User"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────
export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [search, setSearch] = useState("");

  const loadUsers = useCallback(() => {
    setLoading(true);
    getUsersApi()
      .then((r) => setUsers(r.data))
      .catch(() => toast.error("Failed to load users."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = users.filter(
    (u) =>
      u.username?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.role?.toLowerCase().includes(search.toLowerCase()),
  );

  const counts = {
    total: users.length,
    active: users.filter((u) => u.is_active).length,
    admin: users.filter((u) => u.role === "admin").length,
    manager: users.filter((u) => u.role === "manager").length,
    cashier: users.filter((u) => u.role === "cashier").length,
  };

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">
              User Access
              <span className="page-count">({users.length})</span>
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Manage who can access the POS system
            </p>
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
            Add User
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            {
              label: "Total Users",
              value: counts.total,
              color: "text-gray-900",
            },
            {
              label: "Active",
              value: counts.active,
              color: "text-primary-600",
            },
            {
              label: "Managers",
              value: counts.manager,
              color: "text-blue-600",
            },
            {
              label: "Cashiers",
              value: counts.cashier,
              color: "text-gray-700",
            },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {s.label}
              </p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-5 max-w-sm">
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
            placeholder="Search by name, email or role..."
            className="search-input"
          />
        </div>

        {/* Users table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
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
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-500">
                No users found
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {search
                  ? "Try a different search term."
                  : "Add your first user to get started."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">User</th>
                    <th className="th">Email</th>
                    <th className="th text-center">Role</th>
                    <th className="th text-center">Status</th>
                    <th className="th">Joined</th>
                    <th className="th text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const initials = u.username
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    const isSelf = u.id === currentUser?.id;

                    return (
                      <tr key={u.id} className="tr">
                        <td className="td">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-8 h-8 rounded-full bg-primary-100 flex
                              items-center justify-center shrink-0"
                            >
                              <span className="text-xs font-bold text-primary-700">
                                {initials}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">
                                {u.username}
                                {isSelf && (
                                  <span className="ml-2 text-xs text-gray-400 font-normal">
                                    (you)
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="td text-gray-500 text-sm">{u.email}</td>
                        <td className="td text-center">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="td text-center">
                          {u.is_active ? (
                            <span className="badge-green">Active</span>
                          ) : (
                            <span className="badge-red">Inactive</span>
                          )}
                        </td>
                        <td className="td text-gray-500 text-sm">
                          {new Date(u.date_joined).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="td text-center">
                          <button
                            onClick={() => setEditUser(u)}
                            className="btn-icon"
                            title="Edit user"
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Permissions reference */}
        <div className="card p-6 mt-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">
            Role Permissions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th text-left">Feature</th>
                  <th className="th text-center">Cashier</th>
                  <th className="th text-center">Manager</th>
                  <th className="th text-center">Admin</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    feature: "Process Sales (POS)",
                    cashier: true,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "View Inventory",
                    cashier: true,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "Add / Edit Products",
                    cashier: false,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "Record Purchases",
                    cashier: false,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "View Reports",
                    cashier: false,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "Cancel Sales",
                    cashier: false,
                    manager: true,
                    admin: true,
                  },
                  {
                    feature: "Manage Users",
                    cashier: false,
                    manager: false,
                    admin: true,
                  },
                  {
                    feature: "Deactivate Products",
                    cashier: false,
                    manager: false,
                    admin: true,
                  },
                ].map((row) => (
                  <tr key={row.feature} className="tr">
                    <td className="td font-medium text-gray-700">
                      {row.feature}
                    </td>
                    {["cashier", "manager", "admin"].map((role) => (
                      <td key={role} className="td text-center">
                        {row[role] ? (
                          <svg
                            className="w-4 h-4 text-primary-500 mx-auto"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2.5}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-4 h-4 text-gray-300 mx-auto"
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
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAdd && (
        <UserModal
          user={null}
          onClose={() => setShowAdd(false)}
          onSaved={loadUsers}
        />
      )}
      {editUser && (
        <UserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={loadUsers}
        />
      )}
    </Layout>
  );
}
