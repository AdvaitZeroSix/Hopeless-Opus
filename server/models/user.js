import mongoose from "mongoose";

const { Schema } = mongoose;

const blacklistEntry = new Schema({
  active: { type: Boolean, default: false },
  reason: { type: String, default: "", maxlength: 1000 },
  updatedAt: Date,
  updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { _id: false });

const UserSchema = new Schema({
  teamId: {
    type: String,
    required: true,
    unique: true,
  },

  teamLeader: {
    // Was required for the original event-gated signup (pre-approved delegate
    // list). Open/world registration no longer collects or generates it, so
    // it's optional here; sparse keeps the unique index valid for teams with
    // no value.
    delegateId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: true,
    },
    registrationNumber: {
      type: String,
    },
    phone: {
      type: String,
      required: true,
    },
    institute: {
      type: String,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
  },

  player2: {
    delegateId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
    },
    registrationNumber: {
      type: String,
    },
    phone: {
      type: String,
    },
    institute: {
      type: String,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
    },
  },

  password: {
    type: String,
    required: true,
  },

  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },

  mustChangePassword: { type: Boolean, default: false },
  blacklist: {
    team: { type: blacklistEntry, default: () => ({}) },
    teamLeader: { type: blacklistEntry, default: () => ({}) },
    player2: { type: blacklistEntry, default: () => ({}) },
  },

  currentStoryId: {
    type: String,
    default: "01a",
  },

  phaseAccess: {
    2: { type: Boolean, default: false },
    3: { type: Boolean, default: false },
  },
  phaseAccessRevision: { type: Number, default: 0, min: 0 },
  phaseCompletion: { 1: Date, 2: Date },

  registeredAt: {
    type: Date,
    default: Date.now,
  },

  points: {
    type: Number,
    default: 0,
  },

  inventory: {
    type: Object,
    default: {},
  },

  globalStartTime: {
    type: Number,
    default: null,
  },

  sessionId: {
    type: String,
    default: "",
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },

  resetPasswordExpires: {
    type: Date,
    default: null,
  },

  minigames: {
    type: [
      {
        minigameId: { type: String, required: true },
        startedAt: { type: Date, default: null },
        // Set once by POST /minigames/begin when the player presses Start.
        begunAt: { type: Date, default: null },
        completedAt: { type: Date, default: null },
        timerSeconds: { type: Number, default: 300 },
        timeTakenSeconds: { type: Number, default: 0 },
        hintsUsed: { type: Number, default: 0 },
        retries: { type: Number, default: 0 },
        livesLeft: { type: Number, default: 3 },
        completed: { type: Boolean, default: false },
        skipped: { type: Boolean, default: false },
        won: { type: Boolean, default: false },
        score: { type: Number, default: 0 },
      },
    ],
    default: [],
  },
});


UserSchema.index({ role: 1, points: -1, registeredAt: 1 });

const User = mongoose.model("User", UserSchema);
export default User;
