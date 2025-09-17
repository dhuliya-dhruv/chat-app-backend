/**
 * Message routes
 * Handles message sending, fetching, and status updates
 */

import { Router } from 'express';
import { messageController } from '../controllers/message.controller';
import { messageValidation, handleValidationErrors } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All message routes require authentication
router.use(authenticate);

/**
 * POST /api/messages
 * Send a new message
 */
router.post(
  '/',
  messageValidation.send,
  handleValidationErrors,
  messageController.sendMessage
);

/**
 * GET /api/messages/chat/:chatId
 * Get messages for a specific chat
 */
router.get(
  '/chat/:chatId',
  messageValidation.getMessages,
  handleValidationErrors,
  messageController.getChatMessages
);

/**
 * PUT /api/messages/:messageId
 * Edit a message
 */
router.put('/:messageId', messageController.editMessage);

/**
 * DELETE /api/messages/:messageId
 * Delete a message
 */
router.delete('/:messageId', messageController.deleteMessage);

/**
 * POST /api/messages/:messageId/read
 * Mark a message as read
 */
router.post(
  '/:messageId/read',
  messageValidation.markAsRead,
  handleValidationErrors,
  messageController.markAsRead
);

/**
 * POST /api/messages/chat/:chatId/read
 * Mark all messages in a chat as read
 */
router.post('/chat/:chatId/read', messageController.markAllAsRead);

export default router;