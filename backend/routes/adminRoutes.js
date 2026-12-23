const express = require("express");
const router = express.Router();

const { adminLogin, getStats, updateAccount, getMe } = require("../controllers/adminController");
const { listProducts, createProduct, updateProduct, deleteProduct } = require("../controllers/adminProductController");
const offers = require("../controllers/offerController");
const { listOrders, updateOrder, downloadInvoice } = require("../controllers/adminOrderController");
const { uploadImage } = require("../controllers/uploadController");
const {
  listAdminGallery,
  createGalleryImage,
  updateGalleryImage,
  deleteGalleryImage
} = require("../controllers/galleryController");
const adminMiddleware = require("../middleware/adminMiddleware");
const validate = require("../middleware/validate");
const rateLimit = require("../middleware/rateLimit");
const { adminLoginSchema } = require("../validators/authValidator");
const { offerSchema, productSchema, orderUpdateSchema, orderListQuery, accountSchema } = require("../validators/adminValidator");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many login attempts. Try again in 15 minutes."
});

router.post("/login", loginLimiter, validate(adminLoginSchema), adminLogin);

// everything below requires a valid admin token
router.use(adminMiddleware);

router.get("/me", getMe);
router.get("/stats", getStats);

const accountLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
router.patch("/account", accountLimiter, validate(accountSchema), updateAccount);

router.get("/products", listProducts);
router.post("/products", validate(productSchema), createProduct);
router.put("/products/:id", validate(productSchema), updateProduct);
router.delete("/products/:id", deleteProduct);

router.get("/offers", offers.list);
router.post("/offers", validate(offerSchema), offers.create);
router.put("/offers/:id", validate(offerSchema), offers.update);
router.delete("/offers/:id", offers.remove);

router.get("/orders", validate(orderListQuery, "query"), listOrders);
router.patch("/orders/:id", validate(orderUpdateSchema), updateOrder);
router.get("/orders/:id/invoice", downloadInvoice);

router.get("/gallery", listAdminGallery);
router.post("/gallery", createGalleryImage);
router.patch("/gallery/:id", updateGalleryImage);
router.delete("/gallery/:id", deleteGalleryImage);

router.post(
  "/upload",
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "2mb" }),
  uploadImage
);

module.exports = router;
