const { prisma } = require("../config/db");
const AppError = require("../utils/AppError");

// GET /api/gallery  (public - used by frontend gallery.html)
exports.listPublicGallery = async (req, res) => {
  const images = await prisma.galleryImage.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
  });
  res.json({ success: true, images });
};

// GET /api/admin/gallery  (admin - includes inactive)
exports.listAdminGallery = async (req, res) => {
  const images = await prisma.galleryImage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
  });
  res.json({ success: true, images });
};

// POST /api/admin/gallery  { image, caption?, sortOrder? }
exports.createGalleryImage = async (req, res) => {
  const { image, caption, sortOrder } = req.body;
  if (!image) throw new AppError("Image is required", 400);

  const item = await prisma.galleryImage.create({
    data: { image, caption, sortOrder: Number(sortOrder) || 0 }
  });
  res.status(201).json({ success: true, image: item });
};

// PATCH /api/admin/gallery/:id
exports.updateGalleryImage = async (req, res) => {
  const { image, caption, sortOrder, isActive } = req.body;
  const item = await prisma.galleryImage.update({
    where: { id: req.params.id },
    data: {
      ...(image !== undefined && { image }),
      ...(caption !== undefined && { caption }),
      ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) }),
      ...(isActive !== undefined && { isActive })
    }
  });
  res.json({ success: true, image: item });
};

// DELETE /api/admin/gallery/:id
exports.deleteGalleryImage = async (req, res) => {
  await prisma.galleryImage.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: "Image removed" });
};
