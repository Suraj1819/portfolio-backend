import { body, param, query } from "express-validator";

// Contact message validator
export const contactMessageValidator = () => {
  return [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name is required")
      .isLength({ min: 2, max: 50 })
      .withMessage("Name must be between 2 and 50 characters")
      .matches(/^[a-zA-Z\s.'-]+$/)
      .withMessage("Name can only contain letters, spaces, apostrophes, hyphens, and periods")
      .escape(),

    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Please provide a valid email address")
      .normalizeEmail()
      .isLength({ max: 100 })
      .withMessage("Email cannot exceed 100 characters"),

    body("subject")
      .trim()
      .notEmpty()
      .withMessage("Subject is required")
      .isLength({ min: 5, max: 200 })
      .withMessage("Subject must be between 5 and 200 characters")
      .escape(),

    body("message")
      .trim()
      .notEmpty()
      .withMessage("Message is required")
      .isLength({ min: 10, max: 5000 })
      .withMessage("Message must be between 10 and 5000 characters")
  ];
};

// Get messages query validator
export const getMessagesValidator = () => {
  return [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer")
      .toInt(),
    
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100")
      .toInt(),
    
    query("status")
      .optional()
      .isIn(['new', 'read', 'replied', 'archived'])
      .withMessage("Status must be one of: new, read, replied, archived")
  ];
};

// Message ID parameter validator
export const messageIdValidator = () => {
  return [
    param("id")
      .isMongoId()
      .withMessage("Invalid message ID format")
  ];
};

// Update message status validator
export const updateMessageStatusValidator = () => {
  return [
    param("id")
      .isMongoId()
      .withMessage("Invalid message ID format"),
    
    body("status")
      .notEmpty()
      .withMessage("Status is required")
      .isIn(['new', 'read', 'replied', 'archived'])
      .withMessage("Status must be one of: new, read, replied, archived")
  ];
};

// Bulk operations validator
export const bulkOperationsValidator = () => {
  return [
    body("ids")
      .isArray({ min: 1 })
      .withMessage("IDs must be a non-empty array")
      .custom((ids) => {
        return ids.every(id => {
          return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
        });
      })
      .withMessage("All IDs must be valid MongoDB ObjectIds"),
    
    body("operation")
      .notEmpty()
      .withMessage("Operation is required")
      .isIn(['delete', 'archive', 'mark-read', 'mark-replied'])
      .withMessage("Operation must be one of: delete, archive, mark-read, mark-replied")
  ];
};