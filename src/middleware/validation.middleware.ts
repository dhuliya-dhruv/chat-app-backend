/**
 * Validation middleware using express-validator
 * Provides input validation for API endpoints
 */

import { body, param, query, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to check validation results
 */
export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.type === 'field' ? err.path : undefined,
        message: err.msg,
      })),
    });
    return;
  }
  
  next();
};

/**
 * Auth validation rules
 */
export const authValidation = {
  register: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email'),
    body('username')
      .isLength({ min: 3, max: 30 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
  ],
  
  login: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email'),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],
  
  refresh: [
    body('refreshToken')
      .notEmpty()
      .withMessage('Refresh token is required'),
  ],
};

/**
 * Chat validation rules
 */
export const chatValidation = {
  createGroup: [
    body('name')
      .isLength({ min: 1, max: 100 })
      .withMessage('Group name must be 1-100 characters'),
    body('participantIds')
      .isArray({ min: 1 })
      .withMessage('At least one participant is required'),
    body('participantIds.*')
      .isUUID()
      .withMessage('Invalid participant ID'),
  ],
  
  createDirect: [
    body('recipientId')
      .isUUID()
      .withMessage('Invalid recipient ID'),
  ],
  
  addParticipants: [
    param('chatId')
      .isUUID()
      .withMessage('Invalid chat ID'),
    body('userIds')
      .isArray({ min: 1 })
      .withMessage('At least one user ID is required'),
    body('userIds.*')
      .isUUID()
      .withMessage('Invalid user ID'),
  ],
};

/**
 * Message validation rules
 */
export const messageValidation = {
  send: [
    body('chatId')
      .isUUID()
      .withMessage('Invalid chat ID'),
    body('content')
      .isLength({ min: 1, max: 5000 })
      .withMessage('Message must be 1-5000 characters'),
    body('type')
      .optional()
      .isIn(['TEXT', 'IMAGE', 'FILE', 'SYSTEM'])
      .withMessage('Invalid message type'),
  ],
  
  getMessages: [
    param('chatId')
      .isUUID()
      .withMessage('Invalid chat ID'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('before')
      .optional()
      .isISO8601()
      .withMessage('Invalid date format'),
  ],
  
  markAsRead: [
    param('messageId')
      .isUUID()
      .withMessage('Invalid message ID'),
  ],
};

/**
 * User validation rules
 */
export const userValidation = {
  updateProfile: [
    body('username')
      .optional()
      .isLength({ min: 3, max: 30 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
    body('bio')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Bio must be less than 500 characters'),
    body('avatar')
      .optional()
      .isURL()
      .withMessage('Avatar must be a valid URL'),
  ],
  
  search: [
    query('q')
      .isLength({ min: 1 })
      .withMessage('Search query is required'),
  ],
};