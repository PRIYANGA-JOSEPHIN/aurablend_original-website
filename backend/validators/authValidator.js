const { z } = require("zod");

const email = z.string().trim().toLowerCase().email("Enter a valid email");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email,
  phone: z.string().trim().regex(/^\+?[0-9]{10,15}$/, "Enter a valid phone number"),
  password: z.string().min(8, "Password must contain at least 8 characters").max(72)
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required")
});

// admin signs in with username (or email) + password
const adminLoginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, "Username is required").max(120),
  password: z.string().min(1, "Password is required").max(72)
});

module.exports = { registerSchema, loginSchema, adminLoginSchema };
