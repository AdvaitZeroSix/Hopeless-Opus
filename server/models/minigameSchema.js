import mongoose from "mongoose";
const { Schema } = mongoose;

const MinigameSchema = new Schema({
    minigameId: {
        type: String,
        required: true,
        unique: true,
    },

    timer: {
        type: Number,
        default: null,
    },

    startedAt: {
        type: Date,
        default: null,
    },

    tries: {
        type: Number,
        default: null,
        min: 0,
    },
});

export default mongoose.model("Minigame", MinigameSchema);