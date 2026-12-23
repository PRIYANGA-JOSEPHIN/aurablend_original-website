const express = require("express");
const cors = require("cors");
const compression = require("compression");
const path = require("path");
const { exec } = require("child_process");

const env = require("./config/env"); // validates .env first
const { prisma, connectDB } = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const productRoutes = require("./routes/productRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const galleryRoutes = require("./routes/galleryRoutes");
// Phase 2: paymentRoutes, invoiceRoutes (see _legacy_mongo/)

const app = express();
if (env.TRUST_PROXY) app.set("trust proxy", env.TRUST_PROXY);

app.use(cors(env.CORS_ORIGIN ? { origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()) } : undefined));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));

// Frontend static files (unchanged)
app.use(compression()); // smaller HTML / CSS / JS downloads
app.use(express.static(path.join(__dirname, "../frontend"), {
  // media is cached for a day; pages, scripts and styles are re-checked on every visit
  setHeaders: (res, file) => {
    res.set("Cache-Control", /\.(mp4|webp|png|jpe?g|svg|pdf)$/i.test(file) ? "public, max-age=86400" : "no-cache");
  }
}));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/products", productRoutes);
app.get("/api/offers", require("./controllers/offerController").listPublic);
app.use("/api/payments", paymentRoutes);
app.use("/api/gallery", galleryRoutes);

app.get("/api/test", (req, res) => {
  res.json({ success: true, message: "AuraBlend Backend Working!" });
});

app.get("/api/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true, db: "up" });
});

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    const server = app.listen(env.PORT, () => {
      const site = `http://localhost:${env.PORT}`;
      console.log(`\nAuraBlend Server Running on Port ${env.PORT}\n`);
      console.log(`  Website : ${site}`);
      console.log(`  Admin   : ${site}/admin/login.html`);
      console.log("\n  Ctrl + Click a link to open it. Press Ctrl + C to stop the server.\n");

      // open the website automatically (development only, OPEN_BROWSER=false to turn off)
      const autoOpen = env.OPEN_BROWSER ? env.OPEN_BROWSER === "true" : !env.isProd;
      if (autoOpen) {
        const cmd = process.platform === "win32" ? `start "" "${site}"` : process.platform === "darwin" ? `open "${site}"` : `xdg-open "${site}"`;
        exec(cmd, () => {});
      }
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${env.PORT} is already in use. Close the other terminal running the server, or change PORT in .env`);
        process.exit(1);
      }
      throw err;
    });

    const shutdown = () => server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();
