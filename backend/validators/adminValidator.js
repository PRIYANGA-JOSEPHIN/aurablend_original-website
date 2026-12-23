const { z } = require("zod");

const ORDER_STATUS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAYMENT_STATUS = ["PENDING", "PAID", "FAILED"];

const optionalText = (max) =>
  z.string().trim().max(max).optional().transform((v) => v || null);

// uploaded file ("uploads/..."), site image ("images/...") or http(s) URL
const imageRef = z
  .union([
    z.literal(""),
    z
      .string()
      .trim()
      .max(500)
      .regex(/^(?!.*\.\.)(https?:\/\/|images\/|uploads\/)[^\s"'<>]+$/, "Use an uploaded image or a valid image URL")
  ])
  .optional()
  .transform((v) => v || null);

const productSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  description: optionalText(2000),
  price: z.coerce.number().positive("Price must be greater than 0").max(1000000),
  stock: z.coerce.number().int("Stock must be a whole number").min(0).max(100000),
  image: imageRef,
  category: z.string().trim().min(2).max(60).default("Food Products"),
  tag: optionalText(80),
  badge: optionalText(30),
  isActive: z.boolean().default(true)
});

const money = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.number().positive("Must be greater than 0").max(1000000).nullable()
);

// stored empty fields come back as null
const blank = (schema) => z.preprocess((v) => v ?? "", schema);

const offerSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(80),
    quantity: z.coerce.number().int("Whole jars only").min(1).max(50),
    image: blank(imageRef),
    price: money,
    mrp: money,
    badgeText: blank(optionalText(30)),
    description: blank(optionalText(500)),
    weight: blank(optionalText(20)),
    discountPercentage: z.preprocess(
      (v) => (v === "" || v === undefined ? null : v),
      z.coerce.number().min(0).max(99).nullable()
    ),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false)
  })
  .refine((d) => !d.price || !d.mrp || d.mrp >= d.price, { message: "MRP cannot be less than the selling price", path: ["mrp"] });

const orderUpdateSchema = z
  .object({
    orderStatus: z.enum(ORDER_STATUS).optional(),
    paymentStatus: z.enum(PAYMENT_STATUS).optional()
  })
  .refine((d) => d.orderStatus || d.paymentStatus, "Nothing to update");

const orderListQuery = z.object({
  status: z.enum([...ORDER_STATUS, "ACTIVE"]).optional(), // ACTIVE = everything except cancelled
  payment: z.enum(PAYMENT_STATUS).optional(),
  q: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1)
});

const accountSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(72),
    name: z.string().trim().min(2, "Name is too short").max(100).optional(),
    email: z.string().trim().toLowerCase().email("Enter a valid email").optional(),
    username: z
      .string().trim().toLowerCase()
      .regex(/^[a-z0-9._-]{3,30}$/, "Username: 3-30 letters, numbers, . _ -")
      .optional(),
    newPassword: z
      .string().min(10, "Password must be at least 10 characters").max(72)
      .regex(/[a-z]/, "Password needs a lowercase letter")
      .regex(/[A-Z]/, "Password needs an uppercase letter")
      .regex(/[0-9]/, "Password needs a number")
      .optional()
  })
  .refine((d) => d.name || d.email || d.username || d.newPassword, "Nothing to update");

module.exports = { offerSchema, productSchema, orderUpdateSchema, orderListQuery, accountSchema };
