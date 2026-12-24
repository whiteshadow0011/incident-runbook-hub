import mongoose from "mongoose";

const timelineEventSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"],
    required: true,
  },
  note: { type: String, required: true, trim: true },
  author: { type: String, default: "On-Call Engineer", trim: true },
  timestamp: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    service: { type: String, required: true, trim: true, lowercase: true },
    severity: {
      type: String,
      enum: ["SEV-1", "SEV-2", "SEV-3", "SEV-4"],
      required: true,
      default: "SEV-2",
    },
    status: {
      type: String,
      enum: ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"],
      default: "INVESTIGATING",
    },
    summary: { type: String, required: true, trim: true },
    rootCause: { type: String, default: "", trim: true },
    actionItems: [{ type: String, trim: true }],
    linkedRunbook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Runbook",
      default: null,
    },
    timeline: [timelineEventSchema],
    resolvedAt: { type: Date, default: null },
    durationMinutes: { type: Number, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("Incident", incidentSchema);