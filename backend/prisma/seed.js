require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// Placeholder opening stock - set the real number in the DB / admin panel.
// Re-running the seed never resets stock of existing products.
const DEFAULT_STOCK = 100;

// Source: PRODUCTS in frontend/common.js
const products = [
  {
    slug: "jar",
    sku: "AURA-JAR-001",
    name: "Moringa Seed Choco Spread",
    tag: "200 g glass jar",
    badge: "Bestseller",
    price: 349,
    weight: "200 g",
    packaging: "Glass Jar",
    image: "images/jar.png",
    images: ["images/jar.png", "images/products/jar_real.jpg", "images/gal/girl.webp"],
    description:
      "Silky chocolate spread made with moringa seed kernel, cashew, almond, palm candy, cocoa powder and cocoa butter. No added preservatives, artificial colours or flavours.",
    highlights: [
      "200 g glass jar",
      "6 months shelf life (unopened)",
      "Store in a cool, dry place away from direct sunlight",
      "Suitable for all age groups"
    ]
  },
  {
    slug: "gift",
    sku: "AURA-GIFT-001",
    name: "Premium Gift Box",
    tag: "200 g jar in magnetic gift box",
    badge: "Gifting",
    price: 449,
    weight: "200 g",
    packaging: "Magnetic Gift Box",
    image: "images/products/box_real.jpg",
    images: ["images/products/box_real.jpg", "images/products/box_render.jpg"],
    description:
      "The same Moringa Seed Choco Spread, presented in a black & gold gift box with ribbon. Perfect for festivals, weddings and corporate gifting.",
    highlights: [
      "200 g jar + premium box",
      "Gold-foil AuraBlend branding",
      "Bulk & custom gifting available",
      "Ready to gift"
    ]
  }
];

async function main() {
  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {}, // never overwrite prices or details edited in Admin
      create: { ...p, stock: DEFAULT_STOCK }
    });
  }
  console.log(`Seeded ${products.length} products`);

  // The four starting pack products, only when none exist yet (empty database).
  if (!(await prisma.productOffer.count())) {
    const jar = await prisma.product.findUnique({ where: { slug: "jar" } });
    const description =
      "Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.";
    const packs = [
      ["Single Jar", 1, "200 g", 599, 495],
      ["Double Delight", 2, "400 g", 1198, 965],
      ["Family Combo", 3, "600 g", 1797, 1375],
      ["Value Combo", 5, "1 kg", 2995, 2135]
    ];
    await prisma.productOffer.createMany({
      data: packs.map(([name, quantity, weight, mrp, price], i) => ({
        productId: jar.id, name, quantity, weight, mrp, price, description, discountPercentage: 15,
        image: `images/offers/offer-${quantity}.webp`, sortOrder: i + 1, isFeatured: quantity === 3
      }))
    });
    console.log("Seeded 4 pack products");
  }

  const { SEED_ADMIN_NAME, SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    console.warn("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set - admin not created");
    return;
  }

  await prisma.admin.upsert({
    where: { email: SEED_ADMIN_EMAIL.trim().toLowerCase() },
    update: {}, // never overwrite an existing admin's password
    create: {
      name: SEED_ADMIN_NAME || "AuraBlend Admin",
      username: (SEED_ADMIN_USERNAME || "admin").trim().toLowerCase(),
      email: SEED_ADMIN_EMAIL.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 10)
    }
  });
  console.log("Admin ready:", SEED_ADMIN_EMAIL);
  if (SEED_ADMIN_PASSWORD.length < 10) console.warn("Use a stronger SEED_ADMIN_PASSWORD (10+ chars)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
