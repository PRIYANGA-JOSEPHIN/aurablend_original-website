const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/env");
const AppError = require("./AppError");

const signToken = (payload, expiresIn) => jwt.sign(payload, JWT_SECRET, { expiresIn });

// Reads "Authorization: Bearer <token>" and returns the decoded payload
const verifyBearer = (req, missingMessage) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) throw new AppError(missingMessage, 401);

  try {
    return jwt.verify(header.split(" ")[1], JWT_SECRET);
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }
};

module.exports = { signToken, verifyBearer };
