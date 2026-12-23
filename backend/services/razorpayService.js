/**
 * DEMO payment gateway service.
 * This mimics the shape of a real Razorpay integration (createOrder / verifyPayment)
 * so the rest of the app (routes, frontend) doesn't need to change when a real
 * Razorpay key is added later. Right now every payment auto-succeeds — no real
 * money moves and no external API call is made.
 *
 * To go live later: set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in .env and
 * swap the body of these two functions for the real `razorpay` SDK calls
 * (the package is already in package.json).
 */
const crypto = require("crypto");

const DEMO_MODE = !process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET;

async function createPaymentOrder({ amount, orderNumber }) {
  if (DEMO_MODE) {
    return {
      demo: true,
      id: `demo_order_${crypto.randomBytes(6).toString("hex")}`,
      amount: Math.round(Number(amount) * 100), // paise, like real Razorpay
      currency: "INR",
      receipt: orderNumber
    };
  }

  // eslint-disable-next-line global-require
  const Razorpay = require("razorpay");
  const instance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
  return instance.orders.create({
    amount: Math.round(Number(amount) * 100),
    currency: "INR",
    receipt: orderNumber
  });
}

function verifyPayment({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (DEMO_MODE) {
    // Demo mode: always "verified" so the full checkout -> invoice flow can be tested end to end.
    return true;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");
  return expected === razorpaySignature;
}

module.exports = { createPaymentOrder, verifyPayment, DEMO_MODE };
