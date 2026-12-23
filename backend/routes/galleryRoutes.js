const express = require("express");
const router = express.Router();
const { listPublicGallery } = require("../controllers/galleryController");

// Public: GET /api/gallery
router.get("/", listPublicGallery);

module.exports = router;
