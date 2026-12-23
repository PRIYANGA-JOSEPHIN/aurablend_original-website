ALTER TABLE "product_offers" ADD COLUMN "weight" TEXT;
ALTER TABLE "product_offers" ADD COLUMN "discountPercentage" DECIMAL(5,2);

-- Starting product data (runs once; later admin edits and deletes are kept).
-- On an empty database the jar product does not exist yet and seed.js adds these.
DELETE FROM "product_offers" WHERE "quantity" = 4 AND "price" IS NULL;

UPDATE "product_offers" SET "name"='Single Jar', "weight"='200 g', "mrp"=599, "price"=495, "discountPercentage"=15, "badgeText"=NULL,
  "description"='Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', "image"=COALESCE("image",'images/offers/offer-1.webp'), "isFeatured"=false, "sortOrder"=1, "updatedAt"=CURRENT_TIMESTAMP
  WHERE "id"=(SELECT o."id" FROM "product_offers" o JOIN "products" pr ON pr."id"=o."productId" WHERE pr."slug"='jar' AND o."quantity"=1 ORDER BY o."createdAt" LIMIT 1);
INSERT INTO "product_offers" ("id","productId","name","quantity","weight","image","price","mrp","discountPercentage","description","sortOrder","isFeatured","updatedAt")
  SELECT 'pack-1-jar', pr."id", 'Single Jar', 1, '200 g', 'images/offers/offer-1.webp', 495, 599, 15, 'Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', 1, false, CURRENT_TIMESTAMP FROM "products" pr
  WHERE pr."slug"='jar' AND NOT EXISTS (SELECT 1 FROM "product_offers" o WHERE o."productId"=pr."id" AND o."quantity"=1);

UPDATE "product_offers" SET "name"='Double Delight', "weight"='400 g', "mrp"=1198, "price"=965, "discountPercentage"=15, "badgeText"=NULL,
  "description"='Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', "image"=COALESCE("image",'images/offers/offer-2.webp'), "isFeatured"=false, "sortOrder"=2, "updatedAt"=CURRENT_TIMESTAMP
  WHERE "id"=(SELECT o."id" FROM "product_offers" o JOIN "products" pr ON pr."id"=o."productId" WHERE pr."slug"='jar' AND o."quantity"=2 ORDER BY o."createdAt" LIMIT 1);
INSERT INTO "product_offers" ("id","productId","name","quantity","weight","image","price","mrp","discountPercentage","description","sortOrder","isFeatured","updatedAt")
  SELECT 'pack-2-jar', pr."id", 'Double Delight', 2, '400 g', 'images/offers/offer-2.webp', 965, 1198, 15, 'Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', 2, false, CURRENT_TIMESTAMP FROM "products" pr
  WHERE pr."slug"='jar' AND NOT EXISTS (SELECT 1 FROM "product_offers" o WHERE o."productId"=pr."id" AND o."quantity"=2);

UPDATE "product_offers" SET "name"='Family Combo', "weight"='600 g', "mrp"=1797, "price"=1375, "discountPercentage"=15, "badgeText"=NULL,
  "description"='Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', "image"=COALESCE("image",'images/offers/offer-3.webp'), "isFeatured"=true, "sortOrder"=3, "updatedAt"=CURRENT_TIMESTAMP
  WHERE "id"=(SELECT o."id" FROM "product_offers" o JOIN "products" pr ON pr."id"=o."productId" WHERE pr."slug"='jar' AND o."quantity"=3 ORDER BY o."createdAt" LIMIT 1);
INSERT INTO "product_offers" ("id","productId","name","quantity","weight","image","price","mrp","discountPercentage","description","sortOrder","isFeatured","updatedAt")
  SELECT 'pack-3-jar', pr."id", 'Family Combo', 3, '600 g', 'images/offers/offer-3.webp', 1375, 1797, 15, 'Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', 3, true, CURRENT_TIMESTAMP FROM "products" pr
  WHERE pr."slug"='jar' AND NOT EXISTS (SELECT 1 FROM "product_offers" o WHERE o."productId"=pr."id" AND o."quantity"=3);

UPDATE "product_offers" SET "name"='Value Combo', "weight"='1 kg', "mrp"=2995, "price"=2135, "discountPercentage"=15, "badgeText"=NULL,
  "description"='Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', "image"=COALESCE("image",'images/offers/offer-5.webp'), "isFeatured"=false, "sortOrder"=4, "updatedAt"=CURRENT_TIMESTAMP
  WHERE "id"=(SELECT o."id" FROM "product_offers" o JOIN "products" pr ON pr."id"=o."productId" WHERE pr."slug"='jar' AND o."quantity"=5 ORDER BY o."createdAt" LIMIT 1);
INSERT INTO "product_offers" ("id","productId","name","quantity","weight","image","price","mrp","discountPercentage","description","sortOrder","isFeatured","updatedAt")
  SELECT 'pack-5-jar', pr."id", 'Value Combo', 5, '1 kg', 'images/offers/offer-5.webp', 2135, 2995, 15, 'Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.', 4, false, CURRENT_TIMESTAMP FROM "products" pr
  WHERE pr."slug"='jar' AND NOT EXISTS (SELECT 1 FROM "product_offers" o WHERE o."productId"=pr."id" AND o."quantity"=5);
