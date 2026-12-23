const express = require("express");
const router = express.Router();

const { createPayment, verifyPaymentAndInvoice } = require("../controllers/paymentController");
const rateLimit = require("../middleware/rateLimit");

const payLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post("/create", payLimiter, createPayment);
router.post("/verify", payLimiter, verifyPaymentAndInvoice);

module.exports = router;
