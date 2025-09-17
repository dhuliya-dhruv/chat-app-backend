/**
 * Chat controller
 * Handles chat operations
 */

import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../database/config';
import { Chat, User, ChatParticipant, Message } from '../models';
import { asyncHandler } from '../middleware/error.middleware';
import { logger } from '../utils/logger';

class ChatController {
  /**
   * Get all chats for the authenticated user
   */
  getUserChats = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chats = await Chat.findAll({
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: ['isAdmin', 'lastReadAt'] },
        },
        {
          model: Message,
          as: 'messages',
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'username'],
            },
          ],
        },
      ],
      where: {
        '$participants.id$': userId,
      },
      order: [['updatedAt', 'DESC']],
    });

    res.json({
      success: true,
      data: chats,
    });
  });

  /**
   * Create a direct chat
   */
  createDirectChat = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { recipientId } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Check if recipient exists
    const recipient = await User.findByPk(recipientId);
    if (!recipient) {
      res.status(404).json({ success: false, error: 'Recipient not found' });
      return;
    }

    // Check if direct chat already exists between these two users
    // First, find all chats where both users are participants
    const userChats = await ChatParticipant.findAll({
      where: { userId },
      attributes: ['chatId'],
    });

    const chatIds = userChats.map(cp => cp.chatId);

    if (chatIds.length > 0) {
      // Check if recipient is in any of these chats that are direct (not group)
      const existingDirectChat = await Chat.findOne({
        where: {
          id: { [Op.in]: chatIds },
          isGroup: false,
        },
        include: [
          {
            model: User,
            as: 'participants',
            where: { id: recipientId },
            required: true,
          },
        ],
      });

      if (existingDirectChat) {
        // Return existing chat with all participants
        const chatWithAllParticipants = await Chat.findByPk(existingDirectChat.id, {
          include: [
            {
              model: User,
              as: 'participants',
              attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
            },
          ],
        });

        res.json({
          success: true,
          data: chatWithAllParticipants,
          message: 'Existing chat returned',
        });
        return;
      }
    }

    // Create new direct chat
    const chat = await Chat.create({
      isGroup: false,
    });

    // Add participants
    await ChatParticipant.bulkCreate([
      { chatId: chat.id, userId: userId, isAdmin: false },
      { chatId: chat.id, userId: recipientId, isAdmin: false },
    ]);

    // Fetch chat with participants
    const chatWithParticipants = await Chat.findByPk(chat.id, {
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
        },
      ],
    });

    res.status(201).json({
      success: true,
      data: chatWithParticipants,
    });
  });

  /**
   * Create a group chat
   */
  createGroupChat = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { name, participantIds } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Create group chat
    const chat = await Chat.create({
      name,
      isGroup: true,
    });

    // Add creator as admin
    const participants = [
      { chatId: chat.id, userId: userId, isAdmin: true },
    ];

    // Add other participants
    for (const participantId of participantIds) {
      if (participantId !== userId) {
        participants.push({
          chatId: chat.id,
          userId: participantId,
          isAdmin: false,
        });
      }
    }

    await ChatParticipant.bulkCreate(participants);

    // Fetch chat with participants
    const chatWithParticipants = await Chat.findByPk(chat.id, {
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: ['isAdmin'] },
        },
      ],
    });

    res.status(201).json({
      success: true,
      data: chatWithParticipants,
    });
  });

  /**
   * Get chat by ID
   */
  getChatById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chat = await Chat.findByPk(chatId, {
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: ['isAdmin', 'lastReadAt'] },
        },
      ],
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    // Check if user is participant
    const isParticipant = await chat.isParticipant(userId);
    if (!isParticipant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    res.json({
      success: true,
      data: chat,
    });
  });

  /**
   * Update chat details
   */
  updateChat = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;
    const { name, avatar } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chat = await Chat.findByPk(chatId);
    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    // Check if user is admin (for groups) or participant (for direct)
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    if (chat.isGroup && !participant.isAdmin) {
      res.status(403).json({ success: false, error: 'Only admins can update group chats' });
      return;
    }

    // Update chat
    if (name !== undefined) chat.name = name;
    if (avatar !== undefined) chat.avatar = avatar;
    await chat.save();

    res.json({
      success: true,
      data: chat,
    });
  });

  /**
   * Add participants to group chat
   */
  addParticipants = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;
    const { userIds } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chat = await Chat.findByPk(chatId);
    if (!chat || !chat.isGroup) {
      res.status(404).json({ success: false, error: 'Group chat not found' });
      return;
    }

    // Check if user is admin
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId, isAdmin: true },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'Only admins can add participants' });
      return;
    }

    // Add new participants
    const newParticipants = userIds.map((id: string) => ({
      chatId,
      userId: id,
      isAdmin: false,
    }));

    await ChatParticipant.bulkCreate(newParticipants, {
      ignoreDuplicates: true,
    });

    res.json({
      success: true,
      message: 'Participants added successfully',
    });
  });

  /**
   * Remove participant from group chat
   */
  removeParticipant = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user?.id;
    const { chatId, userId } = req.params;

    if (!currentUserId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chat = await Chat.findByPk(chatId);
    if (!chat || !chat.isGroup) {
      res.status(404).json({ success: false, error: 'Group chat not found' });
      return;
    }

    // Check if current user is admin or removing themselves
    const currentParticipant = await ChatParticipant.findOne({
      where: { chatId, userId: currentUserId },
    });

    if (!currentParticipant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    if (!currentParticipant.isAdmin && currentUserId !== userId) {
      res.status(403).json({ success: false, error: 'Only admins can remove other participants' });
      return;
    }

    // Remove participant
    await ChatParticipant.destroy({
      where: { chatId, userId },
    });

    res.json({
      success: true,
      message: 'Participant removed successfully',
    });
  });

  /**
   * Delete chat
   */
  deleteChat = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { chatId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const chat = await Chat.findByPk(chatId);
    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    // Check if user is admin (for groups) or participant (for direct)
    const participant = await ChatParticipant.findOne({
      where: { chatId, userId },
    });

    if (!participant) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    if (chat.isGroup && !participant.isAdmin) {
      res.status(403).json({ success: false, error: 'Only admins can delete group chats' });
      return;
    }

    // Delete chat (cascades to messages and participants)
    await chat.destroy();

    res.json({
      success: true,
      message: 'Chat deleted successfully',
    });
  });
}

export const chatController = new ChatController();