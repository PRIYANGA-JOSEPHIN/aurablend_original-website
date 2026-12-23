# மாற்றங்கள் (23 Dec 2026)

## செய்தவை
- **வீடியோக்கள்:** மொபைலுக்கு உங்கள் 4 portrait கிளிப்கள். clip1_mobile = கிரைண்டர் → ஸ்பூன்/டோஸ்ட்/பான்கேக் → ஸ்ட்ராபெர்ரி/ஐஸ்கிரீம் (22s); clip2_mobile (10s). டெஸ்க்டாப் கிளிப்கள் அதே படம்; audio track மட்டும் நீக்கம். பயன்படாத promo-audio.mp3 சேர்க்கப்படவில்லை.
- **Export / Good for you (மொபைல்):** section-க்கு திரும்ப வரும்போதெல்லாம் மீண்டும் ஓடும்; துகள்கள் எழுத்துகளுக்குப் பின்னால்; bowl படம் load ஆன பிறகே இலக்கு கணக்கீடு. JS/CSS version மாற்றம் (பழைய cache தவிர்க்க).
- **Products பக்கம்:** 5 quantity offers, ஒவ்வொன்றுக்கும் தனி ஜார் படம், Select / Add to Cart / Buy Now.
- **Admin → Offers:** add, edit, delete (confirm), activate/deactivate, வரிசை, படம் upload, preview.
- **Backend:** விலை database-லிருந்து மட்டும்; pack-க்கு ஏற்ப stock குறையும்/திரும்பும்.
- **வேகம்:** gzip compression, media caching.

## சரிசெய்த பிழைகள்
- ஒவ்வொரு `npm start`-லும் seed, Admin-ல் மாற்றிய product விலைகளை பழைய நிலைக்கு மாற்றியது.
- Payment verify, அந்த order-க்கு உரிய payment தானா என்று பார்க்கவில்லை.

## சோதித்தவை (local test database)
- 320, 360, 375, 390, 412, 430, 1366px: பக்கவாட்டு scroll இல்லை, 5 cards, checkout தொகை ₹2,135, சரியான வீடியோ ஃபைல்.
- API: 1 jar ₹495, 5 jars ₹2,135, browser அனுப்பும் போலி விலை புறக்கணிப்பு, stock, cancel, admin add/edit/deactivate/delete.
- 390px: இரண்டு அனிமேஷன்களும் மீண்டும் மீண்டும் ஓடுகின்றன.

## சோதிக்காதவை
- உண்மையான போன் (iPhone/Android), Neon database, உண்மையான Razorpay.
- இந்த சூழலில் Prisma engine download தடை, எனவே சோதனைக்கு மட்டும் pg adapter பயன்படுத்தினேன்; `prisma migrate deploy` இயக்கவில்லை (migration SQL-ஐ நேரடியாக ஓட்டினேன்). ZIP-ல் உங்கள் பழைய Prisma அமைப்பே உள்ளது.
- Google Fonts, Three.js (CDN) தடை செய்யப்பட்டிருந்தது.
- Screen recording, desktop before/after pixel ஒப்பீடு செய்யவில்லை.

## கவனிக்க வேண்டியவை
1. **Payment:** website-ல் Razorpay checkout window இல்லை; demo gateway மட்டுமே. `.env`-ல் Razorpay keys இருந்தால் order "Payment Pending" ஆகவே இருக்கும். Live விற்பனைக்கு முன் இதை இணைக்க வேண்டும்.
2. **15% OFFER badge:** நீங்கள் கொடுத்த MRP (₹599/jar) படி உண்மையான தள்ளுபடி 17.4%, 19.4%, 23.5%, 28.7%. Admin → Offers-ல் badge text அல்லது MRP-ஐ மாற்றலாம்.
3. **4 jars:** விலை இல்லாததால் "Price coming soon". Admin-ல் விலை போடவும். MRP ₹2,396 (599 × 4) என வைத்துள்ளேன்.
4. **clip2 மொபைல்:** நீங்கள் கொடுத்தது 360×640. 720×1280 ஆக upscale செய்தேன்; உண்மையான HD-க்கு அதிக resolution கிளிப் அனுப்பவும்.
5. 1-jar offer செயலில் இருக்கும்போது jar விலை அதிலிருந்தே வரும் (Products tab விலை அல்ல).
6. "World No.1" போன்ற விளம்பரக் கூற்றுக்கு ஆதாரம் வைத்திருக்கவும்.
7. போனில் "Remove animations" / reduce motion on ஆக இருந்தால் nuts அனிமேஷன் ஓடாது.
8. "World No.1 Healthy Product" headline, Delicious ways animation, kids handoff ஏற்கெனவே project-ல் இருந்தன; மாற்றவில்லை.

## மாற்றிய ஃபைல்கள்
- backend/.env.example
- backend/controllers/adminOrderController.js
- backend/controllers/offerController.js
- backend/controllers/orderController.js
- backend/controllers/paymentController.js
- backend/controllers/productController.js
- backend/package-lock.json
- backend/package.json
- backend/prisma/migrations/20261223000000_product_offers/migration.sql
- backend/prisma/schema.prisma
- backend/prisma/seed.js
- backend/routes/adminRoutes.js
- backend/server.js
- backend/services/offerService.js
- backend/validators/adminValidator.js
- frontend/admin/admin.js
- frontend/admin/index.html
- frontend/benefits.js
- frontend/checkout.html
- frontend/common.js
- frontend/contact.html
- frontend/gallery.html
- frontend/index.html
- frontend/offers.css
- frontend/product.html
- frontend/products.html
- frontend/upgrade.css
- frontend/upgrade.js
- start.js
- frontend/images/animations/*.mp4, frontend/images/offers/*.webp

## பின்னர் சேர்த்தவை (ஒரே ZIP)
- `gallery_images` table-க்கு விடுபட்ட migration சேர்க்கப்பட்டது.
- 30 MB வரம்புக்காக: code-ல் எங்கும் பயன்படாத பழைய படங்கள் நீக்கப்பட்டன (உங்கள் original ZIP-களில் உள்ளன); மொபைல் கிளிப்கள் சற்று compress செய்யப்பட்டன (720×1280). டெஸ்க்டாப் கிளிப் தரம் மாறவில்லை.
