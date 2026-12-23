require("dotenv").config();
const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, "is required"),
  DIRECT_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  CORS_ORIGIN: z.string().optional(),
  OPEN_BROWSER: z.enum(["true", "false"]).optional(), // default: opens the site in development only
  TRUST_PROXY: z.coerce.number().int().min(0).optional()
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  parsed.error.issues.forEach((i) => console.error(` - ${i.path.join(".")}: ${i.message}`));
  process.exit(1);
}

module.exports = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === "production"
};
