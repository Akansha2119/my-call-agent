const jwt = require("jsonwebtoken");
const Company = require("../models/Company");
const Agent = require("../models/Agent");

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user to request (could be company or agent)
    if (decoded.role === "company") {
      req.user = await Company.findById(decoded.id).select("-password");
      req.userRole = "company";
    } else {
      req.user = await Agent.findById(decoded.id).select("-password");
      req.userRole = "agent";
    }

    if (!req.user) {
      return res.status(401).json({ message: "User not found" });
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

// Only allow companies
const companyOnly = (req, res, next) => {
  if (req.userRole !== "company") {
    return res.status(403).json({ message: "Access denied: companies only" });
  }
  next();
};

module.exports = { protect, companyOnly };
