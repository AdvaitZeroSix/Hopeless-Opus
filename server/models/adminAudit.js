import mongoose from "mongoose";

const schema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  actorName: { type: String, required: true },
  actorEmail: { type: String, required: true },
  action: { type: String, required: true },
  target: { type: String, required: true },
  reason: { type: String, required: true, maxlength: 1000 },
  status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
  before: mongoose.Schema.Types.Mixed,
  after: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
schema.index({ createdAt: -1 });
export default mongoose.model("AdminAudit", schema);
