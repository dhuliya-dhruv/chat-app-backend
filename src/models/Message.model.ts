/**
 * Message model definition using Sequelize
 * Represents messages in chats
 */

import { 
  Model, 
  DataTypes, 
  Optional,
  Association,
  BelongsToGetAssociationMixin,
  HasManyGetAssociationsMixin
} from 'sequelize';
import { sequelize } from '../database/config';

// Message type enum
export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  FILE = 'FILE',
  SYSTEM = 'SYSTEM'
}

// Message attributes interface
export interface MessageAttributes {
  id: string;
  content: string;
  type: MessageType;
  chatId: string;
  senderId: string;
  editedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface MessageCreationAttributes extends Optional<MessageAttributes, 'id' | 'type' | 'editedAt'> {}

// Message model class
export class Message extends Model<MessageAttributes, MessageCreationAttributes> implements MessageAttributes {
  declare id: string;
  declare content: string;
  declare type: MessageType;
  declare chatId: string;
  declare senderId: string;
  declare editedAt?: Date;
  
  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Associations
  public readonly chat?: any;
  public readonly sender?: any;
  public readonly statuses?: any[];

  // Association methods
  public getChat!: BelongsToGetAssociationMixin<any>;
  public getSender!: BelongsToGetAssociationMixin<any>;
  public getStatuses!: HasManyGetAssociationsMixin<any>;

  // Instance methods
  /**
   * Format message for API response
   */
  public toJSON() {
    return {
      id: this.id,
      content: this.content,
      type: this.type,
      chatId: this.chatId,
      senderId: this.senderId,
      sender: this.sender,
      statuses: this.statuses,
      editedAt: this.editedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Check if message is edited
   */
  public isEdited(): boolean {
    return !!this.editedAt;
  }

  // Associations declarations
  public static associations: {
    chat: Association<Message, any>;
    sender: Association<Message, any>;
    statuses: Association<Message, any>;
  };
}

// Initialize the model
Message.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        len: [1, 5000],
      },
    },
    type: {
      type: DataTypes.ENUM(...Object.values(MessageType)),
      defaultValue: MessageType.TEXT,
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'chats',
        key: 'id',
      },
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    editedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Message',
    tableName: 'messages',
    timestamps: true,
    indexes: [
      { fields: ['chatId', 'createdAt'] },
      { fields: ['senderId'] },
    ],
  }
);

export default Message;