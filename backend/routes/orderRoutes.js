const express = require("express");
const router = express.Router();

const { getMyOrders, getOrderById, createOrder } = require("../controllers/orderController");
const authMiddleware = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const rateLimit = require("../middleware/rateLimit");
const { createOrderSchema } = require("../validators/orderValidator");

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: "Too many orders from this network. Please try again later."
});

router.post("/", orderLimiter, validate(createOrderSchema), createOrder);
router.get("/my-orders", authMiddleware, getMyOrders);
router.get("/:id", authMiddleware, getOrderById);

module.exports = router;
