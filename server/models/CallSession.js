const mongoose = require("mongoose");

const callSessionSchema = new mongoose.Schema(
  {
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    scenario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Scenario",
      required: true,
    },
    transcript: [
      {
        role: { type: String, enum: ["agent", "customer"] },
        message: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    // Scores out of 10
    scores: {
      communication: { type: Number, default: 0 },
      objectionHandling: { type: Number, default: 0 },
      sentimentControl: { type: Number, default: 0 },
      overall: { type: Number, default: 0 },
    },
    feedback: { type: String, default: "" },
    duration: { type: Number, default: 0 }, // in seconds
    status: {
      type: String,
      enum: ["in-progress", "completed"],
      default: "in-progress",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("CallSession", callSessionSchema);
