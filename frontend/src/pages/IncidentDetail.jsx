import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, FileText, Copy, Check, Trash2, Send } from "lucide-react";
import api from "../api";

const STATUSES = ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"];

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Timeline update form
  const [note, setNote] = useState("");
  const [nextStatus, setNextStatus] = useState("INVESTIGATING");
  const [author, setAuthor] = useState("Om");

  // Root cause & action items
  const [rootCause, setRootCause] = useState("");
  const [actionItemsText, setActionItemsText] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  // Postmortem preview
  const [postmortem, setPostmortem] = useState("");
  const [copied, setCopied] = useState(false);

  const loadIncident = async () => {
    try {
      setError("");
      const res = await api.get(`/incidents/${id}`);
      const data = res.data.data;
      setIncident(data);
      setNextStatus(data.status);
      setRootCause(data.rootCause || "");
      setActionItemsText((data.actionItems || []).join("\n"));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load incident");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncident();
  }, [id]);

  const handleAddTimeline = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    try {
      setError("");
      const res = await api.post(`/incidents/${id}/timeline`, {
        status: nextStatus,
        note,
        author,
      });
      setIncident(res.data.data);
      setNote("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add timeline update");
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const actionItems = actionItemsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await api.put(`/incidents/${id}`, {
        title: incident.title,
        service: incident.service,
        severity: incident.severity,
        summary: incident.summary,
        rootCause,
        actionItems,
        linkedRunbook: incident.linkedRunbook?._id || null,
      });
      setIncident(res.data.data);
      setSavedMsg("Saved!");
      setTimeout(() => setSavedMsg(""), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save details");
    }
  };

  const handleGeneratePostmortem = async () => {
    try {
      setError("");
      const res = await api.get(`/incidents/${id}/postmortem`);
      setPostmortem(res.data.data.markdown);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate postmortem");
    }
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(postmortem);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this incident permanently?")) return;
    try {
      await api.delete(`/incidents/${id}`);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete incident");
    }
  };

  if (loading) return <p className="muted">Loading incident...</p>;
  if (!incident) return <div className="card">{error || "Incident not found"}</div>;

  return (
    <div>
      <div className="row between" style={{ marginBottom: "1rem" }}>
        <Link to="/" className="row muted" style={{ gap: "0.35rem" }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
        <div className="row">
          <button className="secondary" onClick={handleGeneratePostmortem}>
            <FileText size={15} /> Generate Postmortem
          </button>
          <button className="danger" onClick={handleDelete}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ borderColor: "#ef4444", marginBottom: "1rem", color: "#fca5a5" }}>
          {error}
        </div>
      )}

      {/* Header Card */}
      <div className="card">
        <div className="row" style={{ marginBottom: "0.5rem" }}>
          <span className={`badge sev-${incident.severity}`}>{incident.severity}</span>
          <span className={`badge status-${incident.status}`}>{incident.status}</span>
          <span className="muted">Service: <strong>{incident.service}</strong></span>
          {incident.durationMinutes && (
            <span className="muted">• MTTR: <strong>{incident.durationMinutes} min</strong></span>
          )}
        </div>
        <h2>{incident.title}</h2>
        <p className="muted" style={{ marginTop: "0.4rem" }}>{incident.summary}</p>
        {incident.linkedRunbook && (
          <p style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
            Linked Runbook:{" "}
            <Link to="/runbooks" style={{ color: "#60a5fa", textDecoration: "underline" }}>
              {incident.linkedRunbook.title}
            </Link>
          </p>
        )}
      </div>

      {/* Postmortem Markdown Modal/Box */}
      {postmortem && (
        <div className="card mt-1" style={{ borderColor: "#3b82f6" }}>
          <div className="row between" style={{ marginBottom: "0.5rem" }}>
            <h3>Postmortem Report (Markdown)</h3>
            <button className="secondary" onClick={handleCopyMarkdown}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? "Copied!" : "Copy Markdown"}
            </button>
          </div>
          <pre>{postmortem}</pre>
        </div>
      )}

      {/* Timeline Update Form + Feed */}
      <div className="card mt-2">
        <h3>Incident Timeline</h3>
        <form onSubmit={handleAddTimeline} className="form-grid">
          <div className="row">
            <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              placeholder="Your name"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
            <input
              style={{ flex: 1 }}
              placeholder="Post status update or investigation finding..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
            <button type="submit">
              <Send size={14} /> Post Update
            </button>
          </div>
        </form>

        <div className="list mt-1">
          {[...incident.timeline].reverse().map((ev, idx) => (
            <div
              key={ev._id || idx}
              style={{
                borderLeft: "2px solid var(--border)",
                paddingLeft: "0.9rem",
                paddingBottom: "0.4rem",
              }}
            >
              <div className="row" style={{ gap: "0.5rem" }}>
                <span className={`badge status-${ev.status}`}>{ev.status}</span>
                <strong style={{ fontSize: "0.85rem" }}>{ev.author}</strong>
                <span className="muted" style={{ fontSize: "0.8rem" }}>
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
              <p style={{ marginTop: "0.25rem", fontSize: "0.92rem" }}>{ev.note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Root Cause & Action Items */}
      <form onSubmit={handleSaveDetails} className="card mt-2 form-grid">
        <div className="row between">
          <h3>Root Cause & Follow-Up Action Items</h3>
          {savedMsg && <span style={{ color: "#86efac", fontSize: "0.85rem" }}>{savedMsg}</span>}
        </div>
        <label className="muted">Root Cause</label>
        <textarea
          rows="2"
          placeholder="What caused this incident?"
          value={rootCause}
          onChange={(e) => setRootCause(e.target.value)}
        />
        <label className="muted">Action Items (one per line)</label>
        <textarea
          rows="3"
          placeholder="Add automated alert for 5xx spike&#10;Enforce Redis TTL in middleware"
          value={actionItemsText}
          onChange={(e) => setActionItemsText(e.target.value)}
        />
        <div>
          <button type="submit">Save Postmortem Details</button>
        </div>
      </form>
    </div>
  );
}