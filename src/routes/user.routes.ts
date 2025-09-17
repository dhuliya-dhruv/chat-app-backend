/**
 * User routes
 * Handles user profile, search, and status updates
 */

import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { userValidation, handleValidationErrors } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All user routes require authentication
router.use(authenticate);

/**
 * GET /api/users/search
 * Search for users by username or email
 */
router.get(
  '/search',
  userValidation.search,
  handleValidationErrors,
  userController.searchUsers
);

/**
 * GET /api/users/:userId
 * Get user profile by ID
 */
router.get('/:userId', userController.getUserById);

/**
 * PUT /api/users/profile
 * Update current user's profile
 */
router.put(
  '/profile',
  userValidation.updateProfile,
  handleValidationErrors,
  userController.updateProfile
);

/**
 * POST /api/users/status
 * Update user online status
 */
router.post('/status', userController.updateOnlineStatus);

/**
 * GET /api/users
 * Get all users (for testing/admin purposes)
 */
router.get('/', userController.getAllUsers);

export default router;