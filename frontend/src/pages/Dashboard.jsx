import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Clock, ArrowRight } from "lucide-react";
import api from "../api";

export default function Dashboard() {
  const [incidents, setIncidents] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, resolved: 0, avgMttrMinutes: 0 });
  const [filters, setFilters] = useState({ search: "", status: "", severity: "" });
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: "",
    service: "",
    severity: "SEV-2",
    summary: "",
    linkedRunbook: "",
    author: "Om",
  });

  const fetchData = async () => {
    try {
      setError("");
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status) params.status = filters.status;
      if (filters.severity) params.severity = filters.severity;

      const [incRes, statsRes, rbRes] = await Promise.all([
        api.get("/incidents", { params }),
        api.get("/incidents/stats"),
        api.get("/runbooks"),
      ]);

      setIncidents(incRes.data.data);
      setStats(statsRes.data.data);
      setRunbooks(rbRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters.status, filters.severity]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setError("");
      await api.post("/incidents", {
        ...form,
        linkedRunbook: form.linkedRunbook || null,
      });
      setForm({
        title: "",
        service: "",
        severity: "SEV-2",
        summary: "",
        linkedRunbook: "",
        author: "Om",
      });
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create incident");
    }
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: "1.25rem" }}>
        <div>
          <h2>Incidents Dashboard</h2>
          <p className="muted">Track active outages, MTTR, and linked recovery runbooks</p>
        </div>
        <button onClick={() => setShowForm((s) => !s)}>
          <Plus size={16} />
          {showForm ? "Cancel" : "Log Incident"}
        </button>
      </div>

      {error && (
        <div className="card" style={{ borderColor: "#ef4444", marginBottom: "1rem", color: "#fca5a5" }}>
          {error}
        </div>
      )}

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Total Incidents</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="card">
          <div className="stat-label">Active</div>
          <div className="stat-value" style={{ color: "#fca5a5" }}>{stats.active}</div>
        </div>
        <div className="card">
          <div className="stat-label">Resolved</div>
          <div className="stat-value" style={{ color: "#86efac" }}>{stats.resolved}</div>
        </div>
        <div className="card">
          <div className="stat-label">Avg MTTR</div>
          <div className="stat-value">{stats.avgMttrMinutes}m</div>
        </div>
      </div>

      {/* Create Incident Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="card form-grid" style={{ marginBottom: "1.5rem" }}>
          <h3>Open New Incident</h3>
          <div className="row">
            <input
              style={{ flex: 2 }}
              placeholder="Incident title (e.g., High 502 rate on Payment API)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              style={{ flex: 1 }}
              placeholder="Service (e.g., payment-api)"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              required
            />
            <select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              <option value="SEV-1">SEV-1 (Critical)</option>
              <option value="SEV-2">SEV-2 (High)</option>
              <option value="SEV-3">SEV-3 (Medium)</option>
              <option value="SEV-4">SEV-4 (Low)</option>
            </select>
          </div>
          <textarea
            rows="2"
            placeholder="Short summary of user impact and symptoms..."
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            required
          />
          <div className="row">
            <select
              style={{ flex: 1 }}
              value={form.linkedRunbook}
              onChange={(e) => setForm({ ...form, linkedRunbook: e.target.value })}
            >
              <option value="">-- Link a Runbook (Optional) --</option>
              {runbooks.map((rb) => (
                <option key={rb._id} value={rb._id}>
                  {rb.title} ({rb.service})
                </option>
              ))}
            </select>
            <input
              placeholder="Reported by"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
            />
            <button type="submit">Create Incident</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <form onSubmit={handleSearchSubmit} className="row" style={{ marginBottom: "1rem" }}>
        <div className="row" style={{ flex: 1 }}>
          <input
            style={{ flex: 1 }}
            placeholder="Search by title, service, or summary..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <button type="submit" className="secondary">
            <Search size={15} /> Search
          </button>
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="INVESTIGATING">INVESTIGATING</option>
          <option value="IDENTIFIED">IDENTIFIED</option>
          <option value="MONITORING">MONITORING</option>
          <option value="RESOLVED">RESOLVED</option>
        </select>
        <select
          value={filters.severity}
          onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
        >
          <option value="">All Severities</option>
          <option value="SEV-1">SEV-1</option>
          <option value="SEV-2">SEV-2</option>
          <option value="SEV-3">SEV-3</option>
          <option value="SEV-4">SEV-4</option>
        </select>
      </form>

      {/* Incident List */}
      {loading ? (
        <p className="muted">Loading incidents...</p>
      ) : incidents.length === 0 ? (
        <div className="card muted">No incidents match your current filters.</div>
      ) : (
        <div className="list">
          {incidents.map((inc) => (
            <Link key={inc._id} to={`/incidents/${inc._id}`} className="card list-item">
              <div className="row between">
                <div className="row">
                  <span className={`badge sev-${inc.severity}`}>{inc.severity}</span>
                  <span className={`badge status-${inc.status}`}>{inc.status}</span>
                  <strong>{inc.title}</strong>
                </div>
                <ArrowRight size={16} className="muted" />
              </div>
              <p className="muted" style={{ marginTop: "0.45rem" }}>{inc.summary}</p>
              <div className="row muted" style={{ marginTop: "0.6rem", fontSize: "0.8rem" }}>
                <span>Service: <strong>{inc.service}</strong></span>
                {inc.linkedRunbook && <span>• Runbook: {inc.linkedRunbook.title}</span>}
                {inc.durationMinutes ? (
                  <span className="row" style={{ gap: "0.25rem" }}>
                    • <Clock size={13} /> Resolved in {inc.durationMinutes}m
                  </span>
                ) : (
                  <span>• Opened {new Date(inc.createdAt).toLocaleString()}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}