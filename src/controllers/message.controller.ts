/**
 * Message controller
 * Handles message operations
 */

import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { Message, MessageStatus, Chat, ChatParticipant, User } from '../models';
import { DeliveryStatus } from '../models/MessageStatus.model';
import { asyncHandler } from '../middleware/error.middleware';
import { io } from '../index';
import { logger } from '../utils/logger';

class MessageController {
  /**
   * Send a message
   */
  sendMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId, content, type = 'TEXT' } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'You are not a participant of this chat' });
      return;
    }

    // Create message
    const message = await Message.create({
      content,
      type,
      chatId,
      senderId: userId,
    });

    // Get all chat participants except sender
    const participants = await ChatParticipant.findAll({
      where: {
        chatId,
        userId: { [Op.ne]: userId },
      },
    });

    // Create message status for each recipient
    const messageStatuses = participants.map(p => ({
      messageId: message.id,
      userId: p.userId,
      status: DeliveryStatus.SENT,
    }));

    await MessageStatus.bulkCreate(messageStatuses);

    // Update chat's updatedAt
    await Chat.update(
      { updatedAt: new Date() },
      { where: { id: chatId } }
    );

    // Update participant's lastReadAt
    participant.lastReadAt = new Date();
    await participant.save();

    // Fetch complete message with sender and statuses
    const completeMessage = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar'],
        },
        {
          model: MessageStatus,
          as: 'statuses',
        },
      ],
    });

    // Emit message to all participants via Socket.IO
    io.to(`chat:${chatId}`).emit('newMessage', completeMessage);

    res.status(201).json({
      success: true,
      data: completeMessage,
    });
  });

  /**
   * Get messages for a chat
   */
  getChatMessages = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;
    const { limit = 50, before } = req.query;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    // Build where clause
    const whereClause: any = { chatId };
    if (before) {
      whereClause.createdAt = { [Op.lt]: new Date(before as string) };
    }

    // Fetch messages
    const messages = await Message.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar'],
        },
        {
          model: MessageStatus,
          as: 'statuses',
          where: { userId },
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit as string),
    });

    res.json({
      success: true,
      data: messages.reverse(), // Return in chronological order
    });
  });

  /**
   * Edit a message
   */
  editMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { messageId } = req.params;
    const { content } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const message = await Message.findByPk(messageId);
    if (!message) {
      res.status(404).json({ success: false, error: 'Message not found' });
      return;
    }

    // Check if user is the sender
    if (message.senderId !== userId) {
      res.status(403).json({ success: false, error: 'You can only edit your own messages' });
      return;
    }

    // Update message
    message.content = content;
    message.editedAt = new Date();
    await message.save();

    // Emit update to chat participants
    io.to(`chat:${message.chatId}`).emit('messageEdited', {
      messageId: message.id,
      content: message.content,
      editedAt: message.editedAt,
    });

    res.json({
      success: true,
      data: message,
    });
  });

  /**
   * Delete a message
   */
  deleteMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { messageId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const message = await Message.findByPk(messageId);
    if (!message) {
      res.status(404).json({ success: false, error: 'Message not found' });
      return;
    }

    // Check if user is the sender
    if (message.senderId !== userId) {
      res.status(403).json({ success: false, error: 'You can only delete your own messages' });
      return;
    }

    const chatId = message.chatId;

    // Delete message
    await message.destroy();

    // Emit deletion to chat participants
    io.to(`chat:${chatId}`).emit('messageDeleted', { messageId });

    res.json({
      success: true,
      message: 'Message deleted successfully',
    });
  });

  /**
   * Mark a message as read
   */
  markAsRead = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { messageId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Find or create message status
    let messageStatus = await MessageStatus.findOne({
      where: { messageId, userId },
    });

    if (!messageStatus) {
      // Create if doesn't exist (shouldn't happen normally)
      messageStatus = await MessageStatus.create({
        messageId,
        userId,
        status: DeliveryStatus.READ,
        readAt: new Date(),
        deliveredAt: new Date(),
      });
    } else {
      // Update status
      await messageStatus.markAsRead();
    }

    // Get message to emit update
    const message = await Message.findByPk(messageId);
    if (message) {
      // Emit read receipt to sender
      io.to(`user:${message.senderId}`).emit('messageRead', {
        messageId,
        userId,
        readAt: messageStatus.readAt,
      });
    }

    res.json({
      success: true,
      data: messageStatus,
    });
  });

  /**
   * Mark all messages in a chat as read
   */
  markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    // Get all messages in the chat
    const messages = await Message.findAll({
      where: { chatId },
      attributes: ['id'],
    });

    const messageIds = messages.map(m => m.id);

    if (messageIds.length > 0) {
      // Update all unread message statuses for this user
      await MessageStatus.update(
        {
          status: DeliveryStatus.READ,
          readAt: new Date(),
          deliveredAt: new Date(),
        },
        {
          where: {
            userId,
            messageId: { [Op.in]: messageIds },
            status: { [Op.ne]: DeliveryStatus.READ },
          },
        }
      );
    }

    // Update participant's lastReadAt
    participant.lastReadAt = new Date();
    await participant.save();

    res.json({
      success: true,
      message: 'All messages marked as read',
    });
  });
}

export const messageController = new MessageController();