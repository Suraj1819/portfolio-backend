import { Router } from "express";
import { 
  sendMessage,
  getAllMessages,
  getMessage,
  updateMessageStatus,
  deleteMessage,
  getDashboardStats,
  bulkOperations
} from "../controllers/contact.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
// import { 
//   getMessagesValidator,
//   messageIdValidator,
//   updateMessageStatusValidator,
// } from "../validators/index.js";
import { contactValidate } from "../middlewares/contact.validator,middleware.js";

const router = Router();

// Public route - Send message
router.route("/send").post(contactValidate, sendMessage);

// // Public route - Get dashboard stats
// router.route("/stats").get(getDashboardStats);

// // Message management routes (simple - no auth needed for portfolio)contactValidate
// router.route("/messages").(getAllMessages);

// router.route("/messages/:id")(contactValidate, getMessage);

// router.route("/messages/:id/status").put(updatcontactValidate, updateMessageStatus);

// router.route("/messages/:id").decontactValidate, deleteMessage);
// contactValidate
// router.route("/messages/bulk").post(contactValidate, bulkOperations);

export default router;