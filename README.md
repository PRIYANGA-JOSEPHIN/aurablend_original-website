# AuraBlend – இயக்கும் முறை

Node.js 18+ தேவை.

1. ZIP-ஐ **புதிய** ஃபோல்டரில் unzip செய்யவும்.
2. உங்கள் பழைய `backend/.env` ஃபைலை `backend/` ஃபோல்டரில் copy செய்யவும் (இல்லையென்றால் `npm start` கேட்கும்).
3. பழைய `frontend/uploads/` மற்றும் invoice ஃபோல்டர் இருந்தால் அவற்றையும் copy செய்யவும்.
4. `npm start` – packages install, database migration, seed, server எல்லாம் தானாக நடக்கும்.
5. Website: http://localhost:5000 · Admin: http://localhost:5000/admin/

Live சர்வரில் update செய்யும் முன் database backup எடுக்கவும். புதிய migration ஒரு table (`product_offers`) மற்றும் ஒரு column (`order_items.unitsPerPack`) சேர்க்கிறது; பழைய data மாறாது.
