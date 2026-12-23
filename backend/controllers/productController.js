const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");

const { applySinglePrice } = require("../services/offerService");

const ACTIVE = { isActive: true };

// GET /api/products
exports.getProducts = async (req, res) => {
  const products = await prisma.product.findMany({
    where: ACTIVE,
    orderBy: { createdAt: "asc" }
  });
  await applySinglePrice(prisma, products);

  res.json({ success: true, count: products.length, products });
};

// GET /api/products/single  (kept for compatibility: the main AuraBlend jar)
exports.getProduct = async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { ...ACTIVE, sku: "AURA-JAR-001" }
  });
  if (!product) throw new AppError("Product not found", 404);
  await applySinglePrice(prisma, [product]);

  res.json({ success: true, product });
};

// GET /api/products/:slug   (slug = frontend id: "jar", "gift")
exports.getProductBySlug = async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { ...ACTIVE, slug: req.params.slug }
  });
  if (!product) throw new AppError("Product not found", 404);
  await applySinglePrice(prisma, [product]);

  res.json({ success: true, product });
};
