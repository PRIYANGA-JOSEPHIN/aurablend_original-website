const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { generateInvoice, invoiceFilePath } = require("../services/invoiceService");
const fs = require("fs");

const PAGE_SIZE = 15;

// GET /api/admin/orders?status=&q=&page=
exports.listOrders = async (req, res) => {
  const { status, payment, q, page } = req.valid;

  const where = {
    ...(status === "ACTIVE" ? { orderStatus: { not: "CANCELLED" } } : status && { orderStatus: status }),
    ...(payment && { paymentStatus: payment }),
    ...(q && {
      OR: [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } }
      ]
    })
  };

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE
    })
  ]);

  res.json({ success: true, orders, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
};

// PATCH /api/admin/orders/:id   { orderStatus?, paymentStatus? }
exports.updateOrder = async (req, res) => {
  const { orderStatus, paymentStatus } = req.body;

  const order = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({
      where: { id: req.params.id },
      include: { items: true }
    });
    if (!current) throw new AppError("Order not found", 404);
    if (current.orderStatus === "CANCELLED") {
      throw new AppError("Cancelled orders cannot be changed", 400);
    }

    // cancelling gives the reserved stock back
    if (orderStatus === "CANCELLED") {
      for (const item of current.items) {
        if (!item.productId) continue; // product was deleted permanently
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity * item.unitsPerPack } }
        });
      }
    }

    return tx.order.update({
      where: { id: current.id },
      data: { orderStatus, paymentStatus },
      include: { items: true }
    });
  });

  res.json({ success: true, message: "Order updated", order });
};

// GET /api/admin/orders/:id/invoice  -> streams (and lazily generates) the PDF invoice
exports.downloadInvoice = async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: true, payments: true }
  });
  if (!order) throw new AppError("Order not found", 404);
  if (order.paymentStatus !== "PAID") {
    throw new AppError("Invoice is only available once the order is marked PAID", 400);
  }

  let fileName = order.invoicePath;
  if (!fileName || !fs.existsSync(invoiceFilePath(fileName))) {
    const generated = await generateInvoice(order);
    fileName = generated.invoicePath;
    await prisma.order.update({
      where: { id: order.id },
      data: { invoiceNumber: generated.invoiceNumber, invoicePath: fileName }
    });
  }

  res.download(invoiceFilePath(fileName), `Invoice-${order.orderNumber}.pdf`);
};
