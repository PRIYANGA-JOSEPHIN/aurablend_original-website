const express = require("express");
const router = express.Router();

const {
  getProducts,
  getProduct,
  getProductBySlug
} = require("../controllers/productController");

router.get("/", getProducts);
router.get("/single", getProduct); // must stay above "/:slug"
router.get("/:slug", getProductBySlug);

module.exports = router;
