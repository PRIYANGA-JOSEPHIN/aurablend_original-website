const { z } = require("zod");

const required = (label, max) => z.string().trim().min(2, `${label} is required`).max(max);

const createOrderSchema = z.object({
  name: required("Name", 100),
  phone: z
    .string()
    .trim()
    .transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  address: z.string().trim().min(10, "Enter your full address").max(300),
  state: required("State", 60),
  city: required("City", 60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode"),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  items: z
    .array(
      z.object({
        slug: z.string().min(1).max(80),
        quantity: z.number().int().min(1).max(50)
      })
    )
    .min(1, "Cart is empty")
    .max(20)
});

module.exports = { createOrderSchema };
