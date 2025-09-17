/**
 * Chat routes
 * Handles chat creation, listing, and management
 */

import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { chatValidation, handleValidationErrors } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All chat routes require authentication
router.use(authenticate);

/**
 * GET /api/chats
 * Get all chats for the authenticated user
 */
router.get('/', chatController.getUserChats);

/**
 * POST /api/chats/direct
 * Create a direct (one-to-one) chat
 */
router.post(
  '/direct',
  chatValidation.createDirect,
  handleValidationErrors,
  chatController.createDirectChat
);

/**
 * POST /api/chats/group
 * Create a group chat
 */
router.post(
  '/group',
  chatValidation.createGroup,
  handleValidationErrors,
  chatController.createGroupChat
);

/**
 * GET /api/chats/:chatId
 * Get chat details by ID
 */
router.get('/:chatId', chatController.getChatById);

/**
 * PUT /api/chats/:chatId
 * Update chat details (name, avatar)
 */
router.put('/:chatId', chatController.updateChat);

/**
 * POST /api/chats/:chatId/participants
 * Add participants to a group chat
 */
router.post(
  '/:chatId/participants',
  chatValidation.addParticipants,
  handleValidationErrors,
  chatController.addParticipants
);

/**
 * DELETE /api/chats/:chatId/participants/:userId
 * Remove a participant from a group chat
 */
router.delete('/:chatId/participants/:userId', chatController.removeParticipant);

/**
 * DELETE /api/chats/:chatId
 * Delete a chat (admin only for groups)
 */
router.delete('/:chatId', chatController.deleteChat);

export default router;