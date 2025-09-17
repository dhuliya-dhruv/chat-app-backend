/**
 * Model associations and exports
 * Defines relationships between all models
 */

import User from './User.model';
import Chat from './Chat.model';
import Message from './Message.model';
import ChatParticipant from './ChatParticipant.model';
import MessageStatus from './MessageStatus.model';
import RefreshToken from './RefreshToken.model';

// Define associations

// User associations
User.hasMany(Message, {
  foreignKey: 'senderId',
  as: 'sentMessages',
  onDelete: 'CASCADE',
});

User.hasMany(RefreshToken, {
  foreignKey: 'userId',
  as: 'refreshTokens',
  onDelete: 'CASCADE',
});

User.hasMany(MessageStatus, {
  foreignKey: 'userId',
  as: 'messageStatuses',
  onDelete: 'CASCADE',
});

User.belongsToMany(Chat, {
  through: ChatParticipant,
  foreignKey: 'userId',
  otherKey: 'chatId',
  as: 'chats',
});

// Chat associations
Chat.belongsToMany(User, {
  through: ChatParticipant,
  foreignKey: 'chatId',
  otherKey: 'userId',
  as: 'participants',
});

Chat.hasMany(Message, {
  foreignKey: 'chatId',
  as: 'messages',
  onDelete: 'CASCADE',
});

Chat.hasMany(ChatParticipant, {
  foreignKey: 'chatId',
  as: 'chatParticipants',
  onDelete: 'CASCADE',
});

// Message associations
Message.belongsTo(Chat, {
  foreignKey: 'chatId',
  as: 'chat',
});

Message.belongsTo(User, {
  foreignKey: 'senderId',
  as: 'sender',
});

Message.hasMany(MessageStatus, {
  foreignKey: 'messageId',
  as: 'statuses',
  onDelete: 'CASCADE',
});

// MessageStatus associations
MessageStatus.belongsTo(Message, {
  foreignKey: 'messageId',
  as: 'message',
});

MessageStatus.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// RefreshToken associations
RefreshToken.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ChatParticipant associations
ChatParticipant.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

ChatParticipant.belongsTo(Chat, {
  foreignKey: 'chatId',
  as: 'chat',
});

// Export all models
export {
  User,
  Chat,
  Message,
  ChatParticipant,
  MessageStatus,
  RefreshToken,
};

// Export a function to sync all models
export const syncModels = async (force = false) => {
  await User.sync({ force });
  await Chat.sync({ force });
  await ChatParticipant.sync({ force });
  await Message.sync({ force });
  await MessageStatus.sync({ force });
  await RefreshToken.sync({ force });
};