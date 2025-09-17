/**
 * ChatParticipant model definition using Sequelize
 * Junction table for many-to-many relationship between users and chats
 */

import { 
  Model, 
  DataTypes, 
  Optional
} from 'sequelize';
import { sequelize } from '../database/config';

// ChatParticipant attributes interface
export interface ChatParticipantAttributes {
  id: string;
  userId: string;
  chatId: string;
  joinedAt: Date;
  isAdmin: boolean;
  lastReadAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface ChatParticipantCreationAttributes extends Optional<ChatParticipantAttributes, 'id' | 'joinedAt' | 'isAdmin' | 'lastReadAt'> {}

// ChatParticipant model class
export class ChatParticipant extends Model<ChatParticipantAttributes, ChatParticipantCreationAttributes> implements ChatParticipantAttributes {
  declare id: string;
  declare userId: string;
  declare chatId: string;
  declare joinedAt: Date;
  declare isAdmin: boolean;
  declare lastReadAt: Date;
  
  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Instance methods
  /**
   * Update last read timestamp
   */
  public async markAsRead(): Promise<void> {
    this.lastReadAt = new Date();
    await this.save();
  }
}

// Initialize the model
ChatParticipant.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'chats',
        key: 'id',
      },
    },
    joinedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    isAdmin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastReadAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'ChatParticipant',
    tableName: 'chat_participants',
    timestamps: true,
    indexes: [
      { fields: ['userId'] },
      { fields: ['chatId'] },
      { unique: true, fields: ['userId', 'chatId'] },
    ],
  }
);

export default ChatParticipant;