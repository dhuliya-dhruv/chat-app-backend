/**
 * Authentication routes
 * Handles user registration, login, token refresh, and logout
 */

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authValidation, handleValidationErrors } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post(
  '/register',
  authValidation.register,
  handleValidationErrors,
  authController.register
);

/**
 * POST /api/auth/login
 * Login user and get tokens
 */
router.post(
  '/login',
  authValidation.login,
  handleValidationErrors,
  authController.login
);

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post(
  '/refresh',
  authValidation.refresh,
  handleValidationErrors,
  authController.refreshToken
);

/**
 * POST /api/auth/logout
 * Logout user and revoke refresh token
 */
router.post('/logout', authenticate, authController.logout);

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get('/me', authenticate, authController.getCurrentUser);

export default router;