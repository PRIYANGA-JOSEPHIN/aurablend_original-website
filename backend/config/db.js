const { PrismaClient, Prisma } = require("@prisma/client");

// Return money (Decimal) as plain numbers in JSON responses
Prisma.Decimal.prototype.toJSON = function () {
  return this.toNumber();
};

const prisma = new PrismaClient();

const connectDB = async () => {
  await prisma.$connect();
  console.log("PostgreSQL (Neon) connected via Prisma");
};

module.exports = { prisma, connectDB };
