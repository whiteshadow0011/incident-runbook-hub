import mongoose from "mongoose";

const stepSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  instruction: { type: String, required: true, trim: true },
  command: { type: String, default: "", trim: true },
  completed: { type: Boolean, default: false },
});

const runbookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    service: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, default: "", trim: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    steps: [stepSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Runbook", runbookSchema);