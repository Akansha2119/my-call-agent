const express = require("express");
const jwt = require("jsonwebtoken");
const Company = require("../models/Company");
const Agent = require("../models/Agent");

const router = express.Router();

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// ── Company Register ──────────────────────────────────────────────────────
router.post("/company/register", async (req, res) => {
  try {
    const { name, email, password, industry } = req.body;

    const exists = await Company.findOne({ email });
    if (exists)
      return res.status(400).json({ message: "Email already registered" });

    const company = await Company.create({ name, email, password, industry });

    res.status(201).json({
      token: generateToken(company._id, "company"),
      user: {
        id: company._id,
        name: company.name,
        email: company.email,
        role: "company",
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Company Login ─────────────────────────────────────────────────────────
router.post("/company/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const company = await Company.findOne({ email });
    if (!company || !(await company.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      token: generateToken(company._id, "company"),
      user: {
        id: company._id,
        name: company.name,
        email: company.email,
        role: "company",
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Agent Login ───────────────────────────────────────────────────────────
router.post("/agent/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const agent = await Agent.findOne({ email }).populate("company", "name");
    if (!agent || !(await agent.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      token: generateToken(agent._id, "agent"),
      user: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        role: "agent",
        company: agent.company,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
