import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";

// Route Imports
import userRouter from "./routes/userRoute.js";
import adminRouter from "./routes/adminRouter.js";
import orderRouter from "./routes/orderRouter.js";
import menuRouter from "./routes/menuRouter.js";
import configRouter from "./routes/configRoutes.js";
import areaRouter from "./routes/areaRoutes.js";

import ocrRoutes from "./routes/ocr.routes.js";

const app = express();

// Fix for __dirname in ES Modules (Required for Linux/Azure)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Middlewares
app.use(express.json());
const allowedOrigins = [
  "http://localhost:5173",
  "https://foodadmin-five.vercel.app", // NO trailing slash
];

app.use(
  cors({
    origin: function (origin, callback) {
      // allow requests with no origin (like Postman or server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) === -1) {
        const msg = `CORS policy: Origin ${origin} not allowed`;
        return callback(new Error(msg), false);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

// Preflight support
app.options(
  "*",
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// 2. Static Folder for Images (Safe for Azure)


// 3. Database Connection with Graceful Error Handling
connectDB()
  .then(() => console.log("✅ Database Connected Successfully"))
  .catch((err) => {
    console.error("❌ Database Connection Failed:", err.message);
    // Don't kill the process immediately to allow Azure to show logs
  });

// 4. API Endpoints
app.use("/api/user", userRouter);
app.use("/api/admin", adminRouter);
app.use("/api/orders", orderRouter);
app.use("/api/menu", menuRouter);
app.use("/api/config", configRouter);
app.use("/api/areas", areaRouter);

app.use("/api/ocr", ocrRoutes);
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
