import mongoose from "mongoose";
const { Schema } = mongoose;

const StorySchema = new Schema({
  storyID: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  text: {
    type: [String],
    required: true,
  },

  characters: {
    type: [String],
    default: [],
  },

  backgroundImg: {
    type: String,
    default: "",
  },

  backgroundMusic: {
    type: String,
    default: "",
  },

  nextID: {
    type: [String],
    required: true,
  },

  levelEnd: {
    type: Boolean,
    default: false,
  },

  choice: {
    type: [String],
    default: [],
  },
});

export default mongoose.model("Story", StorySchema);