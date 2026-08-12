import { Router } from "express";
import {
  sendMessage,
  getAllMessages,
  getMessage,
  updateMessageStatus,
  deleteMessage,
  getDashboardStats,
} from "../controllers/contact.controllers.js";

const router = Router();

// ✅ POST /api/v1/contact/send
router.post("/send", sendMessage);

// GET /api/v1/contact/messages
router.get("/messages", getAllMessages);
router.get("/messages/:id", getMessage);
router.put("/messages/:id/status", updateMessageStatus);
router.delete("/messages/:id", deleteMessage);
router.get("/stats", getDashboardStats);

export default router;