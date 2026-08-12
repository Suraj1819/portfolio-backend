import { body } from "express-validator";

export const contactValidator = [
  body('name')
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters')
    .trim()
    .escape(),
  
  body('phone')
    .notEmpty().withMessage('Phone is required')
    .matches(/^[0-9]{10,15}$/).withMessage('Invalid phone number')
    .trim(),
  
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail()
    .trim(),
  
  body('company')
    .notEmpty().withMessage('Company is required')
    .isLength({ max: 100 }).withMessage('Company name too long')
    .trim()
    .escape(),
  
  body('service')
    .notEmpty().withMessage('Service is required')
    .trim()
    .escape(),
  
  body('budget')
    .notEmpty().withMessage('Budget is required')
    .trim(),
  
  body('studio')
    .notEmpty().withMessage('Studio is required')
    .trim()
    .escape(),
  
  body('message')
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 10, max: 2000 }).withMessage('Message must be 10-2000 characters')
    .trim()
    .escape(),
];