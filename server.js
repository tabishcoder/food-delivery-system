import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";

// Route Imports
import userRoutes from "./routes/userRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import configRoutes from "./routes/configRoutes.js";
import areaRoutes from "./routes/areaRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";


const app = express();

// Fix for __dirname in ES Modules (Required for Linux/Azure)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Middlewares
app.use(express.json());
app.use(cors());

// 2. Static Folder for Images (Safe for Azure)


// 3. Database Connection with Graceful Error Handling
connectDB()
  .then(() => console.log("✅ Database Connected Successfully"))
  .catch((err) => {
    console.error("❌ Database Connection Failed:", err.message);
    // Don't kill the process immediately to allow Azure to show logs
  });

// 4. API Endpoints
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/config", configRoutes);
app.use("/api/areas", areaRoutes);
app.use("/api/categories",categoryRoutes );
app.use("/api/reviews", reviewRoutes);

// 5. Root Route (Health Check)
app.get("/", (req, res) => {
  res
    .status(200)
    .json({ success: true, message: "GharKaKhana API is Running" });
});

// 6. 404 Handler (For non-existent routes)
app.use((req, res) => {
  res.status(404).json({ success: false, message: "API Route Not Found" });
});

// 7. Global Error Handler (The most important part for Production)
app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err.stack);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err.message : {},
  });
});

// 8. Start Server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server started on port ${PORT}`);
});
