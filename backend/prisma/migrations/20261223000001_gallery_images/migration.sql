-- Missing from earlier migrations. Safe if the table already exists.
CREATE TABLE IF NOT EXISTS "gallery_images" (
    "id" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "gallery_images_pkey" PRIMARY KEY ("id")
);
