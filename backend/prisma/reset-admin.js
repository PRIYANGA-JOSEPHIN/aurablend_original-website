require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

(async () => {
  const email = process.env.SEED_ADMIN_EMAIL.trim().toLowerCase();
  const username = (process.env.SEED_ADMIN_USERNAME || "admin").trim().toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);

  await prisma.admin.deleteMany({}); // fresh setup: only admin rows are cleared
  await prisma.admin.create({
    data: { name: process.env.SEED_ADMIN_NAME || "AuraBlend Admin", username, email, passwordHash }
  });
  console.log("Admin reset:", username, email);
})().finally(() => prisma.$disconnect());