import rateLimit from "express-rate-limit";
import helmet from "helmet";

// ✅ Helmet - Security headers
export const securityHeaders = helmet();

// ✅ Rate Limiting - Prevent DDOS
export const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100,
  message: {
    success: false,
    message: "Too many requests, please try again later."
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ✅ Strict Rate Limit for contact form
export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 requests per hour
  message: {
    success: false,
    message: "Too many submissions. Please try again after an hour."
  }
});