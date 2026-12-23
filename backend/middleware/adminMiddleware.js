const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { verifyBearer } = require("../utils/token");

const adminMiddleware = async (req, res, next) => {
  const decoded = verifyBearer(req, "Admin login required");

  if (decoded.role !== "admin") throw new AppError("Admin access only", 403);

  const admin = await prisma.admin.findUnique({
    where: { id: decoded.id },
    select: { id: true, name: true, username: true, email: true, role: true }
  });
  if (!admin) throw new AppError("Admin not found", 401);

  req.admin = admin;
  next();
};

module.exports = adminMiddleware;
