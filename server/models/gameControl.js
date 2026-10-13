import mongoose from "mongoose";

const release = new mongoose.Schema({ open: { type: Boolean, default: false } }, { _id: false });

const schema = new mongoose.Schema({
  _id: { type: String, default: "global" },
  paused: { type: Boolean, default: false },
  testingAllPhasesOpen: { type: Boolean, default: false },
  notice: { type: String, default: "", maxlength: 240 },
  phases: {
    1: { type: release, default: () => ({ open: true }) },
    2: { type: release, default: () => ({ open: false }) },
    3: { type: release, default: () => ({ open: false }) },
  },
  revision: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
export default mongoose.model("GameControl", schema);
