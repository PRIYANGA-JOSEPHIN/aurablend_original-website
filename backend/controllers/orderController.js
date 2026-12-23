const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const crypto = require("crypto");
const { Prisma } = require("@prisma/client");
const { resolveLines } = require("../services/offerService");

// Orders placed by this customer (logged in, or guest orders using the same email)
const ownedBy = (user) => ({ OR: [{ userId: user.id }, { email: user.email }] });

// GET /api/orders/my-orders
exports.getMyOrders = async (req, res) => {
  const orders = await prisma.order.findMany({
    where: ownedBy(req.user),
    include: { items: true },
    orderBy: { createdAt: "desc" }
  });

  res.json({ success: true, orders });
};

// GET /api/orders/:id
exports.getOrderById = async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, ...ownedBy(req.user) },
    include: { items: true }
  });
  if (!order) throw new AppError("Order not found", 404);

  res.json({ success: true, order });
};

const newOrderNumber = () =>
  `AURA-${Date.now().toString(36).toUpperCase()}${crypto.randomInt(100, 999)}`;

// POST /api/orders  (guest checkout - prices and stock are always taken from the DB)
exports.createOrder = async (req, res) => {
  const { name, phone, email, address, state, city, pincode, latitude, longitude, items } = req.body;

  const wanted = new Map(); // slug -> qty (merges duplicate lines)
  for (const { slug, quantity } of items) wanted.set(slug, (wanted.get(slug) || 0) + quantity);

  const order = await prisma.$transaction(
    async (tx) => {
      // name, price and jar count always come from the database, never from the browser
      const resolved = await resolveLines(tx, wanted);

      let total = new Prisma.Decimal(0);
      const lines = [];

      for (const line of resolved) {
        const jars = line.quantity * line.unitsPerPack;
        // atomic stock reservation: only succeeds while enough stock is left
        const { count } = await tx.product.updateMany({
          where: { id: line.productId, stock: { gte: jars } },
          data: { stock: { decrement: jars } }
        });
        if (!count) throw new AppError(`Not enough stock for ${line.productName}`, 409);

        total = total.add(line.unitPrice.mul(line.quantity));
        lines.push(line);
      }

      return tx.order.create({
        data: {
          orderNumber: newOrderNumber(),
          customerName: name,
          email,
          phone,
          deliveryAddress: address,
          state,
          city,
          pincode,
          latitude,
          longitude,
          totalAmount: total,
          items: { create: lines }
        }
      });
    },
    { timeout: 15000 }
  );

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    order: { id: order.id, orderNumber: order.orderNumber, totalAmount: order.totalAmount }
  });
};
