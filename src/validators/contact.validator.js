import { body, param, query, validationResult } from "express-validator";
import ApiError from "../utils/api-error.js";

// ============================================
// CONTACT FORM VALIDATOR
// ============================================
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

    body("phone")
      .trim()
      .notEmpty()
      .withMessage("Phone number is required")
      .isMobilePhone('any')
      .withMessage("Please provide a valid phone number")
      .isLength({ min: 10, max: 15 })
      .withMessage("Phone number must be between 10 and 15 digits"),

    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Please provide a valid email address")
      .normalizeEmail()
      .isLength({ max: 100 })
      .withMessage("Email cannot exceed 100 characters"),

    body("company")
      .trim()
      .notEmpty()
      .withMessage("Company name is required")
      .isLength({ min: 2, max: 100 })
      .withMessage("Company name must be between 2 and 100 characters")
      .escape(),

    body("service")
      .trim()
      .notEmpty()
      .withMessage("Service is required")
      .escape(),

    body("studio")
      .trim()
      .notEmpty()
      .withMessage("Studio is required")
      .escape(),

    body("budget")
      .trim()
      .notEmpty()
      .withMessage("Budget is required")
      .escape(),

    body("message")
      .trim()
      .notEmpty()
      .withMessage("Message is required")
      .isLength({ min: 10, max: 5000 })
      .withMessage("Message must be between 10 and 5000 characters")
      .escape(),
  ];
};

// ============================================
// GET MESSAGES QUERY VALIDATOR
// ============================================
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
      .withMessage("Status must be one of: new, read, replied, archived"),
    
    query("search")
      .optional()
      .trim()
      .escape(),
  ];
};

// ============================================
// MESSAGE ID PARAM VALIDATOR
// ============================================
export const messageIdValidator = () => {
  return [
    param("id")
      .isMongoId()
      .withMessage("Invalid message ID format")
  ];
};

// ============================================
// UPDATE MESSAGE STATUS VALIDATOR
// ============================================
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

// ============================================
// BULK OPERATIONS VALIDATOR
// ============================================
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

// ============================================
// VALIDATION MIDDLEWARE - ApiError Ke Saath
// ============================================
export const validate = (validators) => {
  return async (req, res, next) => {
    // Run all validators
    await Promise.all(validators.map(validator => validator.run(req)));

    const errors = validationResult(req);
    
    if (errors.isEmpty()) {
      return next();
    }

    // Format errors
    const formattedErrors = errors.array().map(err => ({
      field: err.path,
      message: err.msg,
      value: err.value || null,
      location: err.location || 'body'
    }));

    // Throw ApiError
    const error = new ApiError(
      400,
      "Validation failed. Please check your input.",
      formattedErrors
    );

    return next(error);
  };
};