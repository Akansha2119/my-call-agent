const mongoose = require("mongoose");

const scenarioSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Scenario title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
    },
    // The system prompt that tells the AI how to behave as a customer
    customerPersona: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Scenario", scenarioSchema);
