const AppError = require("../utils/AppError");

// offers that can be bought right now
const SELLABLE = { isActive: true, price: { not: null } };

// The plain "jar" product always costs the same as the active single jar offer
async function applySinglePrice(db, products) {
  const singles = await db.productOffer.findMany({
    where: { ...SELLABLE, quantity: 1, productId: { in: products.map((p) => p.id) } },
    orderBy: { sortOrder: "asc" }
  });
  for (const p of products) {
    const offer = singles.find((o) => o.productId === p.id);
    if (offer) p.price = offer.price;
  }
}

// cart map (id -> packs) to order lines. Ids are product slugs or "offer-<id>"
async function resolveLines(db, wanted) {
  const lines = [];
  const slugs = [];
  for (const [id, quantity] of wanted) {
    if (!id.startsWith("offer-")) { slugs.push(id); continue; }
    const offer = await db.productOffer.findFirst({
      where: { ...SELLABLE, id: id.slice(6) },
      include: { product: true }
    });
    if (!offer) throw new AppError("This offer is no longer available. Please refresh your cart", 400);
    lines.push({
      productId: offer.productId,
      productName: `${offer.product.name} - ${offer.name} (${offer.quantity} jar${offer.quantity > 1 ? "s" : ""})`,
      unitPrice: offer.price,
      quantity,
      unitsPerPack: offer.quantity
    });
  }

  const products = await db.product.findMany({ where: { slug: { in: slugs }, isActive: true } });
  if (products.length !== slugs.length) throw new AppError("One or more products are no longer available", 400);
  await applySinglePrice(db, products);
  for (const p of products) {
    lines.push({ productId: p.id, productName: p.name, unitPrice: p.price, quantity: wanted.get(p.slug), unitsPerPack: 1 });
  }
  return lines;
}

module.exports = { applySinglePrice, resolveLines };
