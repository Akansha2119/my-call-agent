const express = require("express");
const Scenario = require("../models/Scenario");
const { protect, companyOnly } = require("../middleware/auth");

const router = express.Router();

// GET all scenarios for the logged-in company (or agent's company)
router.get("/", protect, async (req, res) => {
  try {
    const companyId =
      req.userRole === "company" ? req.user._id : req.user.company;
    const scenarios = await Scenario.find({ company: companyId });
    res.json(scenarios);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create scenario (company only)
router.post("/", protect, companyOnly, async (req, res) => {
  try {
    const { title, description, customerPersona, difficulty } = req.body;
    const scenario = await Scenario.create({
      title,
      description,
      customerPersona,
      difficulty,
      company: req.user._id,
    });
    res.status(201).json(scenario);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE scenario (company only)
router.delete("/:id", protect, companyOnly, async (req, res) => {
  try {
    const scenario = await Scenario.findOneAndDelete({
      _id: req.params.id,
      company: req.user._id,
    });
    if (!scenario)
      return res.status(404).json({ message: "Scenario not found" });
    res.json({ message: "Scenario deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
