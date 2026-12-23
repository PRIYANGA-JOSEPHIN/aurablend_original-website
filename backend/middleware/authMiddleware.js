const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { verifyBearer } = require("../utils/token");

const authMiddleware = async (req, res, next) => {
  const decoded = verifyBearer(req, "Access denied. Please login.");

  if (decoded.role !== "user") throw new AppError("User access only", 403);

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, name: true, email: true, phone: true }
  });
  if (!user) throw new AppError("User not found", 401);

  req.user = user;
  next();
};

module.exports = authMiddleware;
