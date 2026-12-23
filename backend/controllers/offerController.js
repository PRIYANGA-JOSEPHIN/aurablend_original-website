const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");

const ORDER = [{ sortOrder: "asc" }, { quantity: "asc" }];

// GET /api/offers  (customer site: active offers only)
exports.listPublic = async (req, res) => {
  const offers = await prisma.productOffer.findMany({
    // each pack has its own Enable/Disable switch; the parent jar row only holds shared stock,
    // so hiding that row must not hide every pack
    where: { isActive: true },
    include: { product: { select: { stock: true } } },
    orderBy: ORDER
  });
  res.set("Cache-Control", "no-store");
  res.json({
    success: true,
    offers: offers.map(({ product, ...o }) => ({ ...o, stock: Math.floor(product.stock / o.quantity) }))
  });
};

// GET /api/admin/offers
exports.list = async (req, res) => {
  res.json({ success: true, offers: await prisma.productOffer.findMany({ orderBy: ORDER }) });
};

// POST /api/admin/offers
exports.create = async (req, res) => {
  const jar = await prisma.product.findUnique({ where: { slug: "jar" } });
  if (!jar) throw new AppError("The main jar product (slug: jar) is missing", 400);
  const offer = await prisma.productOffer.create({ data: { ...req.body, productId: jar.id } });
  res.status(201).json({ success: true, message: "Product added", offer });
};

const find = async (id) => {
  if (!(await prisma.productOffer.findUnique({ where: { id } }))) throw new AppError("Product not found", 404);
};

// PUT /api/admin/offers/:id
exports.update = async (req, res) => {
  await find(req.params.id);
  const offer = await prisma.productOffer.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, message: "Product updated", offer });
};

// DELETE /api/admin/offers/:id  (past orders keep their own name and price)
exports.remove = async (req, res) => {
  await find(req.params.id);
  await prisma.productOffer.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: "Product deleted" });
};
