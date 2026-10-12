import mongoose from "mongoose";

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  target: { type: String, enum: ["team", "teamLeader", "player2"], required: true },
  reason: { type: String, required: true, maxlength: 1000 },
  status: { type: String, enum: ["open", "resolved"], default: "open" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  resolvedAt: Date,
  resolution: { type: String, maxlength: 1000 },
}, { timestamps: true });
schema.index({ user: 1, status: 1 });
schema.index({ createdAt: -1 });
export default mongoose.model("ModerationFlag", schema);
