import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, default: "global" },
  paused: { type: Boolean, default: false },
  notice: { type: String, default: "", maxlength: 240 },
  revision: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
export default mongoose.model("GameControl", schema);
