import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import contactRoutes from "./routes/contact.routes.js";
import healthCheckRouter from "./routes/healthcheck.routes.js";

dotenv.config();

const app = express();

// ✅ CORS
app.use(cors({
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

app.use(express.json());

// ✅ Routes - NOTE: /api/v1/contact use ho raha hai
app.use("/api/v1/contact", contactRoutes);
app.use("/api/v1/healthcheck", healthCheckRouter);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HappyLamb Production Backend API",
    version: "1.0.0",
    endpoints: {
      contact: "/api/v1/contact/send",
      messages: "/api/v1/contact/messages",
      health: "/api/v1/healthcheck",
    },
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: [
      "/api/v1/contact/send",
      "/api/v1/contact/messages",
      "/api/v1/contact/stats",
      "/api/v1/healthcheck",
    ],
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;