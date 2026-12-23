const bcrypt = require("bcryptjs");
const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { signToken } = require("../utils/token");

const publicUser = ({ id, name, email, phone }) => ({ id, name, email, phone });

// POST /api/auth/register
exports.registerUser = async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (await prisma.user.findUnique({ where: { email } })) {
    throw new AppError("Email already registered", 409);
  }

  const user = await prisma.user.create({
    data: { name, email, phone, passwordHash: await bcrypt.hash(password, 10) }
  });

  res.status(201).json({
    success: true,
    message: "Registration successful",
    user: publicUser(user)
  });
};

// POST /api/auth/login
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError("Invalid email or password", 401);
  }

  res.json({
    success: true,
    message: "Login successful",
    token: signToken({ id: user.id, role: "user" }, "7d"),
    user: publicUser(user)
  });
};
