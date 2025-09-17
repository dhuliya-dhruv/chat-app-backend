/**
 * Socket.IO event handlers
 * Manages real-time communication for chat application
 */

import { Server, Socket } from 'socket.io';
import { Op } from 'sequelize';
import { verifyAccessToken } from '../utils/jwt';
import { User, ChatParticipant, MessageStatus, Message } from '../models';
import { DeliveryStatus } from '../models/MessageStatus.model';
import { logger } from '../utils/logger';

// Store user socket mappings
const userSockets = new Map<string, string>(); // userId -> socketId
const socketUsers = new Map<string, string>(); // socketId -> userId

/**
 * Initialize Socket.IO handlers
 */
export const initializeSocketHandlers = (io: Server) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      // Verify token
      const payload = verifyAccessToken(token);
      
      // Attach user info to socket
      socket.data.userId = payload.userId;
      socket.data.username = payload.username;
      
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Connection handler
  io.on('connection', async (socket: Socket) => {
    const userId = socket.data.userId;
    const username = socket.data.username;
    
    logger.info(`User ${username} (${userId}) connected with socket ${socket.id}`);
    
    // Store socket mapping
    userSockets.set(userId, socket.id);
    socketUsers.set(socket.id, userId);
    
    // Join user's personal room
    socket.join(`user:${userId}`);
    
    // Update user online status
    await User.update(
      { isOnline: true, lastSeen: new Date() },
      { where: { id: userId } }
    );
    
    // Join all user's chat rooms
    const participations = await ChatParticipant.findAll({
      where: { userId },
      attributes: ['chatId'],
    });
    
    for (const participation of participations) {
      socket.join(`chat:${participation.chatId}`);
      logger.debug(`User ${username} joined chat room: chat:${participation.chatId}`);
    }
    
    // Broadcast online status to all users
    socket.broadcast.emit('userOnline', { userId, timestamp: new Date() });
    
    // Handle joining a chat room
    socket.on('joinChat', async (chatId: string) => {
      try {
        // Verify user is participant
        const participant = await ChatParticipant.findOne({
          where: { chatId, userId },
        });
        
        if (participant) {
          socket.join(`chat:${chatId}`);
          logger.debug(`User ${username} joined chat: ${chatId}`);
          
          // Get all messages in the chat
          const messages = await Message.findAll({
            where: { chatId },
            attributes: ['id'],
          });

          const messageIds = messages.map(m => m.id);

          if (messageIds.length > 0) {
            // Mark messages as delivered
            await MessageStatus.update(
              {
                status: DeliveryStatus.DELIVERED,
                deliveredAt: new Date(),
              },
              {
                where: {
                  userId,
                  messageId: { [Op.in]: messageIds },
                  status: DeliveryStatus.SENT,
                },
              }
            );
          }
          
          socket.emit('joinedChat', { chatId, success: true });
        } else {
          socket.emit('joinedChat', { chatId, success: false, error: 'Not a participant' });
        }
      } catch (error) {
        logger.error('Error joining chat:', error);
        socket.emit('joinedChat', { chatId, success: false, error: 'Failed to join chat' });
      }
    });
    
    // Handle leaving a chat room
    socket.on('leaveChat', (chatId: string) => {
      socket.leave(`chat:${chatId}`);
      logger.debug(`User ${username} left chat: ${chatId}`);
    });
    
    // Handle typing indicators
    socket.on('typing', ({ chatId, isTyping }: { chatId: string; isTyping: boolean }) => {
      socket.to(`chat:${chatId}`).emit('userTyping', {
        userId,
        username,
        chatId,
        isTyping,
      });
    });
    
    // Handle message delivery acknowledgment
    socket.on('messageDelivered', async ({ messageId }: { messageId: string }) => {
      try {
        const messageStatus = await MessageStatus.findOne({
          where: { messageId, userId },
        });
        
        if (messageStatus && messageStatus.status === DeliveryStatus.SENT) {
          await messageStatus.markAsDelivered();
          
          // Notify sender
          const message = await require('../models').Message.findByPk(messageId);
          if (message) {
            io.to(`user:${message.senderId}`).emit('deliveryUpdate', {
              messageId,
              userId,
              status: DeliveryStatus.DELIVERED,
              deliveredAt: messageStatus.deliveredAt,
            });
          }
        }
      } catch (error) {
        logger.error('Error updating message delivery status:', error);
      }
    });
    
    // Handle message read acknowledgment
    socket.on('messageRead', async ({ messageId }: { messageId: string }) => {
      try {
        const messageStatus = await MessageStatus.findOne({
          where: { messageId, userId },
        });
        
        if (messageStatus) {
          await messageStatus.markAsRead();
          
          // Notify sender
          const message = await require('../models').Message.findByPk(messageId);
          if (message) {
            io.to(`user:${message.senderId}`).emit('readUpdate', {
              messageId,
              userId,
              status: DeliveryStatus.READ,
              readAt: messageStatus.readAt,
            });
          }
        }
      } catch (error) {
        logger.error('Error updating message read status:', error);
      }
    });
    
    // Handle disconnection
    socket.on('disconnect', async () => {
      logger.info(`User ${username} (${userId}) disconnected`);
      
      // Remove socket mapping
      userSockets.delete(userId);
      socketUsers.delete(socket.id);
      
      // Update user offline status
      await User.update(
        { isOnline: false, lastSeen: new Date() },
        { where: { id: userId } }
      );
      
      // Broadcast offline status to all users
      socket.broadcast.emit('userOffline', { 
        userId, 
        lastSeen: new Date() 
      });
    });
    
    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for user ${username}:`, error);
    });
  });
};

/**
 * Get socket ID for a user
 */
export const getUserSocketId = (userId: string): string | undefined => {
  return userSockets.get(userId);
};

/**
 * Get user ID for a socket
 */
export const getSocketUserId = (socketId: string): string | undefined => {
  return socketUsers.get(socketId);
};