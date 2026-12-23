const crypto = require("crypto");
const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "product";

// GET /api/admin/products  (includes hidden products)
exports.listProducts = async (req, res) => {
  const products = await prisma.product.findMany({ orderBy: { createdAt: "asc" } });
  res.json({ success: true, products });
};

// POST /api/admin/products
exports.createProduct = async (req, res) => {
  let slug = slugify(req.body.name);
  if (await prisma.product.findUnique({ where: { slug } })) {
    slug += `-${crypto.randomBytes(2).toString("hex")}`;
  }

  const product = await prisma.product.create({
    data: {
      ...req.body,
      slug, // slug is the id the customer site uses
      sku: `AB-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      images: req.body.image ? [req.body.image] : []
    }
  });

  res.status(201).json({ success: true, message: "Product created", product });
};

// PUT /api/admin/products/:id
exports.updateProduct = async (req, res) => {
  const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError("Product not found", 404);

  const data = { ...req.body };
  if (data.image) data.images = [data.image, ...existing.images.slice(1)]; // keep gallery, swap main image

  const product = await prisma.product.update({ where: { id: existing.id }, data });
  res.json({ success: true, message: "Product updated", product });
};

// DELETE /api/admin/products/:id            -> hides the product from the website
// DELETE /api/admin/products/:id?permanent=1 -> removes a hidden product for good (past orders keep their snapshot)
exports.deleteProduct = async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) throw new AppError("Product not found", 404);

  if (req.query.permanent !== "1") {
    await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });
    return res.json({ success: true, message: "Product hidden from the website" });
  }

  if (product.isActive) throw new AppError("Hide the product first, then delete it", 400);
  await prisma.product.delete({ where: { id: product.id } });
  res.json({ success: true, message: "Product deleted permanently" });
};
