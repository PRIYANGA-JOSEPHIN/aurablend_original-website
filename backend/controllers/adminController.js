const bcrypt = require("bcryptjs");
const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { signToken } = require("../utils/token");

const publicAdmin = ({ id, name, username, email, role }) => ({ id, name, username, email, role });

// POST /api/admin/login
exports.adminLogin = async (req, res) => {
  const { identifier, password } = req.body;

  const admin = await prisma.admin.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier }] }
  });
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    throw new AppError("Invalid admin credentials", 401);
  }

  res.json({
    success: true,
    message: "Admin login successful",
    token: signToken({ id: admin.id, role: "admin" }, "1d"),
    admin: publicAdmin(admin)
  });
};

// GET /api/admin/me
exports.getMe = (req, res) => res.json({ success: true, admin: publicAdmin(req.admin) });

// GET /api/admin/stats
exports.getStats = async (req, res) => {
  const [products, orders, pending, revenue, lowStock, recentOrders] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.count({ where: { orderStatus: "PENDING" } }),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { orderStatus: { not: "CANCELLED" } }
    }),
    prisma.product.count({ where: { isActive: true, stock: { lte: 5 } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { items: true } })
  ]);

  res.json({
    success: true,
    stats: { products, orders, pending, lowStock, orderValue: revenue._sum.totalAmount ?? 0 },
    recentOrders
  });
};

// PATCH /api/admin/account  { currentPassword, username?, newPassword? }
exports.updateAccount = async (req, res) => {
  const { currentPassword, name, email, username, newPassword } = req.body;

  const admin = await prisma.admin.findUnique({ where: { id: req.admin.id } });
  if (!(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    throw new AppError("Current password is incorrect", 403);
  }

  // username and email must stay unique; both are used to sign in
  const clash = await prisma.admin.findFirst({
    where: {
      id: { not: admin.id },
      OR: [...(username ? [{ username }, { email: username }] : []), ...(email ? [{ email }, { username: email }] : [])]
    }
  });
  if (clash) throw new AppError("That username or email is already in use", 409);

  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data: {
      ...(name && { name }),
      ...(email && { email }),
      ...(username && { username }),
      ...(newPassword && { passwordHash: await bcrypt.hash(newPassword, 12) })
    }
  });

  res.json({
    success: true,
    message: "Account updated",
    token: signToken({ id: updated.id, role: "admin" }, "1d"),
    admin: publicAdmin(updated)
  });
};
