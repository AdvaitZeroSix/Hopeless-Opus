import mongoose from "mongoose"
const {Schema} = mongoose

const MinigameSessionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
      required: true,
    },

    minigameId: {
      type: String,
      required: true,
      index: true,
    },

    timerSeconds: {
      type: Number,
      default: 300,
    },

    startedAt: {
      type: Date,
      default: null,
    },

    triesLeft: {
      type: Number,
      default: 0,
    },

    completed: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
    },

    score: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

MinigameSessionSchema.index(
    {user:1,minigameId:1},
    {unique:true}
);

export default mongoose.model("MinigameSession",MinigameSessionSchema);