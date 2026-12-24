import { useEffect, useState } from "react";
import { Plus, Copy, Check, RotateCcw, Trash2, Terminal } from "lucide-react";
import api from "../api";

export default function Runbooks() {
  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    service: "",
    description: "",
    tags: "",
    steps: [{ instruction: "", command: "" }],
  });

  const fetchRunbooks = async () => {
    try {
      setError("");
      const res = await api.get("/runbooks");
      setRunbooks(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load runbooks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRunbooks();
  }, []);

  const handleToggleStep = async (runbookId, stepId, completed) => {
    try {
      const res = await api.patch(`/runbooks/${runbookId}/steps/${stepId}`, { completed });
      setRunbooks((prev) => prev.map((rb) => (rb._id === runbookId ? res.data.data : rb)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update step");
    }
  };

  const handleReset = async (runbookId) => {
    try {
      const res = await api.post(`/runbooks/${runbookId}/reset`);
      setRunbooks((prev) => prev.map((rb) => (rb._id === runbookId ? res.data.data : rb)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset checklist");
    }
  };

  const handleDelete = async (runbookId) => {
    if (!window.confirm("Delete this runbook?")) return;
    try {
      await api.delete(`/runbooks/${runbookId}`);
      setRunbooks((prev) => prev.filter((rb) => rb._id !== runbookId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete runbook");
    }
  };

  const handleCopy = (stepId, cmd) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(stepId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const addStepRow = () => {
    setForm({ ...form, steps: [...form.steps, { instruction: "", command: "" }] });
  };

  const updateStepRow = (index, field, value) => {
    const updated = form.steps.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    setForm({ ...form, steps: updated });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const tags = form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const validSteps = form.steps.filter((s) => s.instruction.trim());

      await api.post("/runbooks", {
        title: form.title,
        service: form.service,
        description: form.description,
        tags,
        steps: validSteps,
      });

      setForm({
        title: "",
        service: "",
        description: "",
        tags: "",
        steps: [{ instruction: "", command: "" }],
      });
      setShowForm(false);
      fetchRunbooks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create runbook");
    }
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: "1.25rem" }}>
        <div>
          <h2>Runbook Library</h2>
          <p className="muted">Interactive recovery checklists with copyable CLI commands</p>
        </div>
        <button onClick={() => setShowForm((s) => !s)}>
          <Plus size={16} />
          {showForm ? "Cancel" : "New Runbook"}
        </button>
      </div>

      {error && (
        <div className="card" style={{ borderColor: "#ef4444", marginBottom: "1rem", color: "#fca5a5" }}>
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="card form-grid" style={{ marginBottom: "1.5rem" }}>
          <h3>Create Runbook</h3>
          <div className="row">
            <input
              style={{ flex: 2 }}
              placeholder="Runbook title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              style={{ flex: 1 }}
              placeholder="Service (e.g., postgres)"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              required
            />
          </div>
          <input
            placeholder="Short description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <input
            placeholder="Tags (comma-separated, e.g., db, failover, memory)"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />

          <div className="muted" style={{ marginTop: "0.25rem" }}>Recovery Steps</div>
          {form.steps.map((step, i) => (
            <div key={i} className="row">
              <input
                style={{ flex: 1 }}
                placeholder={`Step ${i + 1} instruction`}
                value={step.instruction}
                onChange={(e) => updateStepRow(i, "instruction", e.target.value)}
                required
              />
              <input
                style={{ flex: 1 }}
                placeholder="CLI command (optional)"
                value={step.command}
                onChange={(e) => updateStepRow(i, "command", e.target.value)}
              />
            </div>
          ))}
          <div className="row">
            <button type="button" className="secondary" onClick={addStepRow}>
              <Plus size={14} /> Add Step
            </button>
            <button type="submit">Save Runbook</button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="muted">Loading runbooks...</p>
      ) : (
        <div className="list">
          {runbooks.map((rb) => {
            const doneCount = rb.steps.filter((s) => s.completed).length;
            return (
              <div key={rb._id} className="card">
                <div className="row between">
                  <div>
                    <div className="row">
                      <h3>{rb.title}</h3>
                      <span className="badge status-MONITORING">{rb.service}</span>
                    </div>
                    <p className="muted" style={{ marginTop: "0.25rem" }}>{rb.description}</p>
                    <div className="row" style={{ marginTop: "0.4rem", gap: "0.4rem" }}>
                      {rb.tags?.map((tag) => (
                        <span key={tag} className="muted" style={{ fontSize: "0.78rem" }}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="row">
                    <span className="muted" style={{ fontSize: "0.85rem" }}>
                      {doneCount}/{rb.steps.length} done
                    </span>
                    <button className="secondary" onClick={() => handleReset(rb._id)} title="Reset steps">
                      <RotateCcw size={14} />
                    </button>
                    <button className="danger" onClick={() => handleDelete(rb._id)} title="Delete runbook">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="list mt-1">
                  {rb.steps.map((step) => (
                    <div
                      key={step._id}
                      style={{
                        background: "var(--bg)",
                        border: "1px solid var(--border)",
                        borderRadius: "6px",
                        padding: "0.7rem",
                      }}
                    >
                      <label className="row" style={{ cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={step.completed}
                          onChange={() => handleToggleStep(rb._id, step._id, !step.completed)}
                        />
                        <span
                          style={{
                            textDecoration: step.completed ? "line-through" : "none",
                            color: step.completed ? "var(--muted)" : "var(--text)",
                          }}
                        >
                          <strong>{step.order}.</strong> {step.instruction}
                        </span>
                      </label>
                      {step.command && (
                        <div className="row between" style={{ marginTop: "0.5rem" }}>
                          <code
                            style={{
                              fontSize: "0.82rem",
                              color: "#93c5fd",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.35rem",
                            }}
                          >
                            <Terminal size={13} /> {step.command}
                          </code>
                          <button
                            type="button"
                            className="secondary"
                            style={{ padding: "0.25rem 0.55rem", fontSize: "0.75rem" }}
                            onClick={() => handleCopy(step._id, step.command)}
                          >
                            {copiedId === step._id ? <Check size={12} /> : <Copy size={12} />}
                            {copiedId === step._id ? "Copied" : "Copy"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}