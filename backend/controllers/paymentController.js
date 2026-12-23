const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");
const { createPaymentOrder, verifyPayment, DEMO_MODE } = require("../services/razorpayService");
const { generateInvoice } = require("../services/invoiceService");

// POST /api/payments/create  { orderId }
// Starts a payment attempt for an already-placed (PENDING) order.
exports.createPayment = async (req, res) => {
  const { orderId } = req.body;
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError("Order not found", 404);
  if (order.paymentStatus === "PAID") throw new AppError("Order is already paid", 400);

  const rpOrder = await createPaymentOrder({ amount: order.totalAmount, orderNumber: order.orderNumber });

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      razorpayOrderId: rpOrder.id,
      amount: order.totalAmount,
      status: "PENDING"
    }
  });

  res.status(201).json({
    success: true,
    demo: DEMO_MODE,
    paymentId: payment.id,
    razorpayOrder: rpOrder
  });
};

// POST /api/payments/verify  { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method }
// Confirms the payment, marks the order PAID and generates the invoice PDF.
exports.verifyPaymentAndInvoice = async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method } = req.body;

  const ok = verifyPayment({ razorpayOrderId, razorpayPaymentId, razorpaySignature });
  if (!ok) throw new AppError("Payment verification failed", 400);

  const attempt = await prisma.payment.findFirst({ where: { orderId, razorpayOrderId } });
  if (!attempt) throw new AppError("Payment does not match this order", 400);

  const order = await prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus: "PAID",
      orderStatus: "CONFIRMED",
      payments: {
        updateMany: {
          where: { razorpayOrderId },
          data: {
            razorpayPaymentId: razorpayPaymentId || `demo_pay_${Date.now()}`,
            razorpaySignature,
            method: method || "Demo Gateway",
            status: "PAID"
          }
        }
      }
    },
    include: { items: true, payments: true }
  });

  const { invoiceNumber, invoicePath } = await generateInvoice(order);

  await prisma.order.update({
    where: { id: order.id },
    data: { invoiceNumber, invoicePath }
  });

  res.json({ success: true, message: "Payment verified, order confirmed", invoiceNumber });
};
