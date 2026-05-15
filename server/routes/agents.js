const express = require("express");
const Agent = require("../models/Agent");
const CallSession = require("../models/CallSession");
const { protect, companyOnly } = require("../middleware/auth");

const router = express.Router();

// GET all agents for a company
router.get("/", protect, companyOnly, async (req, res) => {
  try {
    const agents = await Agent.find({ company: req.user._id }).select(
      "-password",
    );
    res.json(agents);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create a new agent (company creates agents)
router.post("/", protect, companyOnly, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const exists = await Agent.findOne({ email });
    if (exists)
      return res.status(400).json({ message: "Email already in use" });

    const agent = await Agent.create({
      name,
      email,
      password,
      company: req.user._id,
    });

    const agentObj = agent.toObject();
    delete agentObj.password;

    res.status(201).json(agentObj);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE an agent
router.delete("/:id", protect, companyOnly, async (req, res) => {
  try {
    const agent = await Agent.findOne({
      _id: req.params.id,
      company: req.user._id,
    });
    if (!agent) return res.status(404).json({ message: "Agent not found" });

    await agent.deleteOne();
    res.json({ message: "Agent removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET agent's own call history (agent uses this)
router.get("/my-calls", protect, async (req, res) => {
  try {
    const calls = await CallSession.find({ agent: req.user._id })
      .populate("scenario", "title difficulty")
      .sort({ createdAt: -1 });
    res.json(calls);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
