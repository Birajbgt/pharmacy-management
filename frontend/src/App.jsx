import { useCallback, useEffect, useMemo, useState } from "react";
import { api, clearTokens, hasSession, jsonBody, listData, saveTokens } from "./api.js";

const roleLabels = {
  SUPER_ADMIN: "Super admin",
  BRANCH_ADMIN: "Branch admin",
  STAFF: "Staff",
};

const pageItems = [
  { id: "overview", label: "Overview", roles: ["SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"] },
  { id: "branches", label: "Branches", roles: ["SUPER_ADMIN"] },
  { id: "users", label: "Team & access", roles: ["SUPER_ADMIN"] },
  { id: "medicines", label: "Medicines", roles: ["SUPER_ADMIN", "BRANCH_ADMIN"] },
  { id: "batches", label: "Medicine batches", roles: ["SUPER_ADMIN", "BRANCH_ADMIN"] },
  { id: "inventory", label: "Inventory", roles: ["SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"] },
  { id: "movements", label: "Stock movements", roles: ["SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"] },
  { id: "sales", label: "Sales history", roles: ["SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"] },
  { id: "checkout", label: "New sale", roles: ["SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"] },
];

const emptyData = {
  branches: [],
  users: [],
  medicines: [],
  batches: [],
  inventory: [],
  movements: [],
  sales: [],
};

function messageFrom(error) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function money(value) {
  return Number(value || 0).toLocaleString(undefined, { style: "currency", currency: "NPR" });
}

function date(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function Table({ columns, rows, empty = "No records found." }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((row, index) => (
            <tr key={row.id ?? index}>
              {columns.map((column) => <td key={column.label}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}
            </tr>
          )) : <tr><td className="empty-cell" colSpan={columns.length}>{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", password: "", email: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        await api("/api/auth/register/", {
          method: "POST",
          body: jsonBody({ username: form.username, password: form.password, email: form.email }),
        });
      }
      const tokens = await api("/api/auth/login/", {
        method: "POST",
        body: jsonBody({ username: form.username, password: form.password }),
      });
      saveTokens(tokens);
      await onLogin();
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark">+</div>
        <p className="eyebrow">PHARMACY OPERATIONS</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="muted">{mode === "login" ? "Sign in to manage your branch." : "New registrations start with staff access."}</p>
        <form className="stack-form" onSubmit={submit}>
          {mode === "register" && <Field label="Email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />}
          <Field label="Username" autoComplete="username" value={form.username} onChange={(username) => setForm({ ...form, username })} required />
          <Field label="Password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={(password) => setForm({ ...form, password })} required />
          {error && <Notice kind="error">{error}</Notice>}
          <button className="button primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Register and sign in"}</button>
        </form>
        <button className="text-button" onClick={() => { setError(""); setMode(mode === "login" ? "register" : "login"); }}>
          {mode === "login" ? "Need an account? Register" : "Already have an account? Sign in"}
        </button>
      </section>
    </main>
  );
}

function Field({ label, value, onChange, type = "text", required = false, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value ?? ""} required={required} onChange={(event) => onChange(event.target.value)} {...props} />
    </label>
  );
}

function SelectField({ label, value, onChange, children, required = false }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value ?? ""} required={required} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

function Notice({ kind = "info", children }) {
  return <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("overview");
  const [data, setData] = useState(emptyData);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(hasSession);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setData(emptyData);
    setPage("overview");
  }, []);

  const loadData = useCallback(async (currentUser) => {
    setLoading(true);
    setLoadError("");
    const role = currentUser.role;
    const requests = [
      ["inventory", "/api/inventory/"],
      ["movements", "/api/stock-movements/"],
      ["sales", "/api/sales/"],
    ];
    if (role === "SUPER_ADMIN") {
      requests.push(["branches", "/api/branches/"], ["users", "/api/auth/users/"]);
    }
    if (role === "SUPER_ADMIN" || role === "BRANCH_ADMIN") {
      requests.push(["medicines", "/api/medicines/"], ["batches", "/api/batches/"]);
    }
    const results = await Promise.all(requests.map(async ([key, path]) => {
      try {
        return [key, listData(await api(path)), null];
      } catch (error) {
        return [key, [], `${key}: ${messageFrom(error)}`];
      }
    }));
    setData((previous) => ({
      ...emptyData,
      ...previous,
      ...Object.fromEntries(results.map(([key, value]) => [key, value])),
    }));
    const errors = results.map(([, , error]) => error).filter(Boolean);
    setLoadError(errors.join(" "));
    setLoading(false);
  }, []);

  const establishSession = useCallback(async () => {
    const profile = await api("/api/auth/me/");
    setUser(profile);
    setPage("overview");
    await loadData(profile);
  }, [loadData]);

  useEffect(() => {
    if (!hasSession()) {
      setAuthLoading(false);
      return;
    }
    establishSession().catch((error) => {
      setLoadError(messageFrom(error));
      logout();
    }).finally(() => setAuthLoading(false));
  }, [establishSession, logout]);

  useEffect(() => {
    const onExpired = () => {
      logout();
      setNotice({ kind: "error", text: "Your session expired. Please sign in again." });
    };
    window.addEventListener("pharmacy:session-expired", onExpired);
    return () => window.removeEventListener("pharmacy:session-expired", onExpired);
  }, [logout]);

  const runAction = useCallback(async (action, success) => {
    setNotice(null);
    try {
      await action();
      setNotice({ kind: "success", text: success });
      if (user) await loadData(user);
      return true;
    } catch (error) {
      setNotice({ kind: "error", text: messageFrom(error) });
      return false;
    }
  }, [loadData, user]);

  const visiblePages = pageItems.filter((item) => item.roles.includes(user?.role));
  const title = visiblePages.find((item) => item.id === page)?.label || "Overview";

  if (authLoading) return <div className="splash">Loading your workspace…</div>;
  if (!user) return <Login onLogin={establishSession} />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="side-brand"><span className="brand-mark small">+</span><span>pharmacy<span className="brand-light">desk</span></span></div>
        <p className="side-label">WORKSPACE</p>
        <nav>
          {visiblePages.map((item) => (
            <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); setNotice(null); }}>
              <span className="nav-dot">{item.label.slice(0, 1)}</span>{item.label}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="profile-mini">
            <div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div>
            <div className="profile-text"><strong>{user.username}</strong><span>{roleLabels[user.role] || user.role}</span></div>
          </div>
          <button className="nav-item logout" onClick={logout}>Sign out</button>
          <a className="docs-link" href="/api/docs/" target="_blank" rel="noreferrer">API documentation ↗</a>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div><p className="eyebrow">PHARMACY MANAGEMENT</p><h1>{title}</h1></div>
          <div className="top-actions">
            <span className="today">{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
            <button className="button quiet" onClick={() => loadData(user)} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh"}</button>
          </div>
        </header>
        <section className="content">
          {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
          {loadError && <Notice kind="error">{loadError}</Notice>}
          {page === "overview" && <Overview data={data} user={user} onNavigate={setPage} />}
          {page === "branches" && user.role === "SUPER_ADMIN" && <Branches data={data} runAction={runAction} />}
          {page === "users" && user.role === "SUPER_ADMIN" && <Users data={data} runAction={runAction} user={user} />}
          {page === "medicines" && ["SUPER_ADMIN", "BRANCH_ADMIN"].includes(user.role) && <Medicines data={data} runAction={runAction} />}
          {page === "batches" && ["SUPER_ADMIN", "BRANCH_ADMIN"].includes(user.role) && <Batches data={data} runAction={runAction} />}
          {page === "inventory" && <Inventory data={data} user={user} runAction={runAction} />}
          {page === "movements" && <Movements data={data} />}
          {page === "sales" && <Sales data={data} />}
          {page === "checkout" && <Checkout data={data} user={user} runAction={runAction} />}
        </section>
      </main>
    </div>
  );
}

function Overview({ data, user, onNavigate }) {
  const lowStock = data.inventory.filter((item) => item.quantity <= 5).length;
  const totalQuantity = data.inventory.reduce((sum, item) => sum + Number(item.quantity), 0);
  const todaySales = data.sales.filter((sale) => new Date(sale.created_at).toDateString() === new Date().toDateString());
  const todayTotal = todaySales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const cards = [
    { label: user.role === "SUPER_ADMIN" ? "Branches" : "My branch", value: user.role === "SUPER_ADMIN" ? data.branches.length : user.branch_name || "Not assigned", icon: "⌂" },
    { label: "Items in stock", value: totalQuantity.toLocaleString(), icon: "▦" },
    { label: "Low stock batches", value: lowStock, icon: "!" },
    { label: "Sales today", value: money(todayTotal), icon: "↗" },
  ];
  return (
    <>
      <div className="welcome-row">
        <div><h2>Good to see you, {user.username}.</h2><p className="muted">Here’s a snapshot of your pharmacy operations.</p></div>
        <button className="button primary" onClick={() => onNavigate("checkout")}>＋ New sale</button>
      </div>
      <div className="stat-grid">{cards.map((card) => <article className="stat-card" key={card.label}><span className="stat-icon">{card.icon}</span><p>{card.label}</p><strong>{card.value}</strong></article>)}</div>
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading"><div><h3>Recent sales</h3><p className="muted">Latest completed transactions</p></div><button className="text-button" onClick={() => onNavigate("sales")}>View all →</button></div>
          <Table columns={[
            { label: "Invoice", key: "invoice_number" },
            { label: "Branch", key: "branch_name" },
            { label: "Total", render: (row) => money(row.total) },
            { label: "Date", render: (row) => date(row.created_at) },
          ]} rows={data.sales.slice(0, 5)} />
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading"><div><h3>Quick actions</h3><p className="muted">Common tasks for your role</p></div></div>
          {["checkout", "inventory", ...(user.role !== "STAFF" ? ["medicines", "batches"] : [])].map((id) => {
            const item = pageItems.find((candidate) => candidate.id === id);
            return <button className="quick-action" key={id} onClick={() => onNavigate(id)}><span>{item?.label}</span><b>→</b></button>;
          })}
        </section>
      </div>
    </>
  );
}

function Branches({ data, runAction }) {
  const blank = { name: "", address: "", phone: "", is_active: true };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const path = editing ? `/api/branches/${editing}/` : "/api/branches/";
    const ok = await runAction(() => api(path, { method: editing ? "PATCH" : "POST", body: jsonBody(form) }), editing ? "Branch updated." : "Branch created.");
    if (ok) { setForm(blank); setEditing(null); }
  }
  function edit(branch) { setEditing(branch.id); setForm({ name: branch.name, address: branch.address, phone: branch.phone || "", is_active: branch.is_active }); }
  return (
    <div className="management-grid">
      <section className="panel form-panel">
        <PanelHeading title={editing ? "Update branch" : "Add a branch"} subtitle="Branch profile and contact details" />
        <form className="stack-form" onSubmit={submit}>
          <Field label="Branch name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
          <Field label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} required />
          <Field label="Phone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
          <label className="check-field"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} /> Active branch</label>
          <div className="form-actions"><button className="button primary">{editing ? "Save changes" : "Create branch"}</button>{editing && <button type="button" className="button quiet" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}</div>
        </form>
      </section>
      <section className="panel">
        <PanelHeading title="All branches" subtitle={`${data.branches.length} branch records`} />
        <Table columns={[
          { label: "Branch", key: "name" }, { label: "Address", key: "address" },
          { label: "Phone", key: "phone" }, { label: "Status", render: (row) => <Status active={row.is_active} /> },
          { label: "", render: (row) => <button className="table-action" onClick={() => edit(row)}>Edit</button> },
        ]} rows={data.branches} />
      </section>
    </div>
  );
}

function Users({ data, runAction, user }) {
  const [drafts, setDrafts] = useState({});
  function draftFor(account) {
    return drafts[account.id] || { role: account.role, branch: account.branch ?? "", is_active: account.is_active };
  }
  async function save(account) {
    const draft = draftFor(account);
    const ok = await runAction(() => api(`/api/auth/users/${account.id}/`, {
      method: "PATCH",
      body: jsonBody({ role: draft.role, branch: draft.branch || null, is_active: draft.is_active }),
    }), `Access updated for ${account.username}.`);
    if (ok) setDrafts((value) => { const next = { ...value }; delete next[account.id]; return next; });
  }
  return (
    <section className="panel">
      <PanelHeading title="Team & access" subtitle="Registrations start as staff. Set each user’s role and branch here." />
      <div className="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Branch</th><th>Enabled</th><th /></tr></thead>
          <tbody>{data.users.map((account) => {
            const draft = draftFor(account);
            return <tr key={account.id}>
              <td><strong>{account.username}</strong>{account.id === user.id && <span className="you-tag">YOU</span>}</td>
              <td>{account.email || "—"}</td>
              <td><select value={draft.role} onChange={(event) => setDrafts({ ...drafts, [account.id]: { ...draft, role: event.target.value } })}>
                {Object.entries(roleLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select></td>
              <td><select value={draft.branch} onChange={(event) => setDrafts({ ...drafts, [account.id]: { ...draft, branch: event.target.value } })}>
                <option value="">No branch</option>{data.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </select></td>
              <td><input aria-label={`Enable ${account.username}`} type="checkbox" checked={draft.is_active} onChange={(event) => setDrafts({ ...drafts, [account.id]: { ...draft, is_active: event.target.checked } })} /></td>
              <td><button className="table-action" onClick={() => save(account)}>Save</button></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  );
}

function Medicines({ data, runAction }) {
  const blank = { name: "", category: "", description: "", unit_price: "0.00", is_active: true };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const ok = await runAction(() => api(editing ? `/api/medicines/${editing}/` : "/api/medicines/", {
      method: editing ? "PATCH" : "POST", body: jsonBody(form),
    }), editing ? "Medicine updated." : "Medicine added.");
    if (ok) { setForm(blank); setEditing(null); }
  }
  return (
    <div className="management-grid">
      <section className="panel form-panel">
        <PanelHeading title={editing ? "Edit medicine" : "Add medicine"} subtitle="Catalog name, category and selling price" />
        <form className="stack-form" onSubmit={submit}>
          <Field label="Medicine name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
          <Field label="Category" value={form.category} onChange={(category) => setForm({ ...form, category })} required />
          <Field label="Unit price" type="number" value={form.unit_price} onChange={(unit_price) => setForm({ ...form, unit_price })} required min="0" step="0.01" />
          <label className="field"><span>Description</span><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <div className="form-actions"><button className="button primary">{editing ? "Save changes" : "Add medicine"}</button>{editing && <button type="button" className="button quiet" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}</div>
        </form>
      </section>
      <section className="panel">
        <PanelHeading title="Medicine catalog" subtitle={`${data.medicines.length} active medicines`} />
        <Table columns={[
          { label: "Medicine", key: "name" }, { label: "Category", key: "category" },
          { label: "Unit price", render: (row) => money(row.unit_price) },
          { label: "", render: (row) => <button className="table-action" onClick={() => { setEditing(row.id); setForm({ name: row.name, category: row.category, description: row.description || "", unit_price: row.unit_price, is_active: row.is_active }); }}>Edit</button> },
        ]} rows={data.medicines} />
      </section>
    </div>
  );
}

function Batches({ data, runAction }) {
  const blank = { medicine: "", batch_number: "", expiry_date: "", purchase_price: "0.00" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const ok = await runAction(() => api(editing ? `/api/batches/${editing}/` : "/api/batches/", {
      method: editing ? "PATCH" : "POST", body: jsonBody({ ...form, medicine: Number(form.medicine) }),
    }), editing ? "Batch updated." : "Batch created.");
    if (ok) { setForm(blank); setEditing(null); }
  }
  return (
    <div className="management-grid">
      <section className="panel form-panel">
        <PanelHeading title={editing ? "Edit batch" : "Add medicine batch"} subtitle="Record the batch code, expiry and purchase cost" />
        <form className="stack-form" onSubmit={submit}>
          <SelectField label="Medicine" value={form.medicine} onChange={(medicine) => setForm({ ...form, medicine })} required>
            <option value="">Choose medicine</option>{data.medicines.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </SelectField>
          <Field label="Batch number" value={form.batch_number} onChange={(batch_number) => setForm({ ...form, batch_number })} required />
          <Field label="Expiry date" type="date" value={form.expiry_date} onChange={(expiry_date) => setForm({ ...form, expiry_date })} required />
          <Field label="Purchase price" type="number" value={form.purchase_price} onChange={(purchase_price) => setForm({ ...form, purchase_price })} required min="0" step="0.01" />
          <div className="form-actions"><button className="button primary" disabled={!data.medicines.length}>{editing ? "Save changes" : "Add batch"}</button>{editing && <button type="button" className="button quiet" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}</div>
        </form>
      </section>
      <section className="panel">
        <PanelHeading title="Medicine batches" subtitle={`${data.batches.length} batches`} />
        <Table columns={[
          { label: "Medicine", key: "medicine_name" }, { label: "Batch", key: "batch_number" },
          { label: "Expiry", render: (row) => date(row.expiry_date) }, { label: "Purchase price", render: (row) => money(row.purchase_price) },
          { label: "", render: (row) => <button className="table-action" onClick={() => { setEditing(row.id); setForm({ medicine: String(row.medicine), batch_number: row.batch_number, expiry_date: row.expiry_date, purchase_price: row.purchase_price }); }}>Edit</button> },
        ]} rows={data.batches} />
      </section>
    </div>
  );
}

function Inventory({ data, user, runAction }) {
  const [branch, setBranch] = useState(user.role === "SUPER_ADMIN" ? "" : String(user.branch || ""));
  const [batch, setBatch] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  async function addStock(event) {
    event.preventDefault();
    const ok = await runAction(() => api("/api/inventory/add_stock/", {
      method: "POST",
      body: jsonBody({ branch: Number(branch), batch: Number(batch), quantity: Number(quantity), note }),
    }), "Stock added and movement recorded.");
    if (ok) { setBatch(""); setQuantity("1"); setNote(""); }
  }
  return (
    <>
      {user.role !== "STAFF" && <section className="panel stock-add-panel">
        <PanelHeading title="Receive stock" subtitle="Add quantities to a branch and create an audit movement" />
        <form className="inline-form" onSubmit={addStock}>
          {user.role === "SUPER_ADMIN" && <SelectField label="Branch" value={branch} onChange={setBranch} required>
            <option value="">Choose branch</option>{data.branches.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </SelectField>}
          <SelectField label="Medicine batch" value={batch} onChange={setBatch} required>
            <option value="">Choose batch</option>{data.batches.map((item) => <option key={item.id} value={item.id}>{item.medicine_name} · {item.batch_number}</option>)}
          </SelectField>
          <Field label="Quantity" type="number" min="1" value={quantity} onChange={setQuantity} required />
          <Field label="Note (optional)" value={note} onChange={setNote} />
          <button className="button primary" disabled={!data.batches.length}>Add stock</button>
        </form>
        {!data.batches.length && <p className="muted small-note">Add a medicine and batch before receiving stock.</p>}
      </section>}
      <section className="panel">
        <PanelHeading title="Current stock" subtitle={user.role === "SUPER_ADMIN" ? "Inventory across all branches" : `Inventory for ${user.branch_name || "your assigned branch"}`} />
        <Table columns={[
          { label: "Medicine", key: "medicine_name" }, { label: "Batch", key: "batch_number" },
          ...(user.role === "SUPER_ADMIN" ? [{ label: "Branch", key: "branch_name" }] : []),
          { label: "Quantity", render: (row) => <span className={row.quantity <= 5 ? "quantity low" : "quantity"}>{row.quantity}</span> },
          { label: "Last updated", render: (row) => new Date(row.updated_at).toLocaleString() },
        ]} rows={data.inventory} empty="No stock records available for this branch." />
      </section>
    </>
  );
}

function Movements({ data }) {
  return (
    <section className="panel">
      <PanelHeading title="Stock movement history" subtitle="Audit trail for incoming and outgoing inventory" />
      <Table columns={[
        { label: "Type", render: (row) => <span className={`movement-type ${row.movement_type.toLowerCase()}`}>{row.movement_type}</span> },
        { label: "Branch", render: (row) => row.branch_name || `Branch ${row.branch}` },
        { label: "Batch", render: (row) => row.batch_number || `Batch ${row.batch}` },
        { label: "Quantity", key: "quantity" }, { label: "Reference", key: "reference" },
        { label: "Note", key: "note" }, { label: "Date", render: (row) => new Date(row.created_at).toLocaleString() },
      ]} rows={data.movements} />
    </section>
  );
}

function Sales({ data }) {
  return (
    <section className="panel">
      <PanelHeading title="Sales history" subtitle="Completed invoices for your accessible branch or branches" />
      <Table columns={[
        { label: "Invoice", key: "invoice_number" }, { label: "Branch", render: (row) => row.branch_name || `Branch ${row.branch}` },
        { label: "Items", render: (row) => row.items?.map((item) => `${item.medicine} × ${item.quantity}`).join(", ") || "—" },
        { label: "Total", render: (row) => money(row.total) }, { label: "Sold", render: (row) => new Date(row.created_at).toLocaleString() },
      ]} rows={data.sales} />
    </section>
  );
}

function Checkout({ data, user, runAction }) {
  const availableBranches = user.role === "SUPER_ADMIN" ? data.branches : [];
  const defaultBranch = user.role === "SUPER_ADMIN" ? "" : user.branch || "";
  const [branch, setBranch] = useState(String(defaultBranch));
  const [cart, setCart] = useState([{ batch: "", quantity: "1" }]);
  const [done, setDone] = useState(null);
  const stockForBranch = useMemo(() => data.inventory.filter((row) => !branch || String(row.branch) === String(branch)), [data.inventory, branch]);
  const eligible = stockForBranch.filter((row) => Number(row.quantity) > 0);
  function changeLine(index, key, value) {
    setCart((items) => items.map((item, current) => current === index ? { ...item, [key]: value } : item));
  }
  async function submit(event) {
    event.preventDefault();
    const items = cart.map((line) => ({ batch: Number(line.batch), quantity: Number(line.quantity) }));
    await runAction(async () => {
      const result = await api("/api/sales/checkout/", { method: "POST", body: jsonBody({ branch: Number(branch), items }) });
      setDone(result);
      setCart([{ batch: "", quantity: "1" }]);
    }, "Sale completed and inventory updated.");
  }
  return (
    <div className="checkout-layout">
      <form className="panel checkout-panel" onSubmit={submit}>
        <PanelHeading title="Create a sale" subtitle="Choose available batches and quantities" />
        {user.role === "SUPER_ADMIN" ? <SelectField label="Branch" value={branch} onChange={(value) => { setBranch(value); setCart([{ batch: "", quantity: "1" }]); }} required>
          <option value="">Choose branch</option>{availableBranches.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </SelectField> : <div className="branch-summary"><span>Branch</span><strong>{user.branch_name || "No branch assigned"}</strong></div>}
        <div className="cart-heading"><strong>Sale items</strong><span>{cart.length} {cart.length === 1 ? "line" : "lines"}</span></div>
        <div className="cart-list">
          {cart.map((line, index) => {
            const chosen = eligible.find((row) => String(row.batch) === String(line.batch));
            return <div className="cart-line" key={index}>
              <SelectField label="Batch" value={line.batch} onChange={(value) => changeLine(index, "batch", value)} required>
                <option value="">Choose available stock</option>{eligible.map((item) => <option key={item.id} value={item.batch}>{item.medicine_name} · {item.batch_number} ({item.quantity} available)</option>)}
              </SelectField>
              <Field label={`Qty${chosen ? ` · ${chosen.quantity} available` : ""}`} type="number" min="1" max={chosen?.quantity} value={line.quantity} onChange={(value) => changeLine(index, "quantity", value)} required />
              {cart.length > 1 && <button type="button" aria-label="Remove item" className="remove-line" onClick={() => setCart((items) => items.filter((_, current) => current !== index))}>×</button>}
            </div>;
          })}
        </div>
        <button type="button" className="text-button add-line" onClick={() => setCart([...cart, { batch: "", quantity: "1" }])}>＋ Add another item</button>
        {!eligible.length && <Notice kind="info">No available inventory was found for this branch.</Notice>}
        <button className="button primary full" disabled={!eligible.length || !branch}>Complete sale</button>
      </form>
      <aside className="panel receipt-panel">
        <span className="receipt-icon">✓</span><h3>{done ? "Sale completed" : "Ready to checkout?"}</h3>
        {done ? <><p className="muted">Invoice {done.invoice_number} was created.</p><div className="receipt-total"><span>Total</span><strong>{money(done.total)}</strong></div><button className="button quiet full" onClick={() => setDone(null)}>Start another sale</button></> : <p className="muted">The server calculates prices, validates stock, and records the sale and stock movements together.</p>}
      </aside>
    </div>
  );
}

function PanelHeading({ title, subtitle }) {
  return <div className="panel-heading"><div><h3>{title}</h3><p className="muted">{subtitle}</p></div></div>;
}

function Status({ active }) {
  return <span className={`status ${active ? "enabled" : "disabled"}`}>{active ? "Active" : "Inactive"}</span>;
}

export default App;
