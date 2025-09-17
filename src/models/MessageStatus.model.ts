/**
 * MessageStatus model definition using Sequelize
 * Tracks delivery and read status for each message recipient
 */

import { 
  Model, 
  DataTypes, 
  Optional
} from 'sequelize';
import { sequelize } from '../database/config';

// Delivery status enum
export enum DeliveryStatus {
  SENT = 'SENT',           // Single gray tick
  DELIVERED = 'DELIVERED', // Double gray tick
  READ = 'READ'           // Double blue tick
}

// MessageStatus attributes interface
export interface MessageStatusAttributes {
  id: string;
  messageId: string;
  userId: string;
  status: DeliveryStatus;
  deliveredAt?: Date;
  readAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface MessageStatusCreationAttributes extends Optional<MessageStatusAttributes, 'id' | 'status' | 'deliveredAt' | 'readAt'> {}

// MessageStatus model class
export class MessageStatus extends Model<MessageStatusAttributes, MessageStatusCreationAttributes> implements MessageStatusAttributes {
  declare id: string;
  declare messageId: string;
  declare userId: string;
  declare status: DeliveryStatus;
  declare deliveredAt?: Date;
  declare readAt?: Date;
  
  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Instance methods
  /**
   * Mark message as delivered
   */
  public async markAsDelivered(): Promise<void> {
    if (this.status === DeliveryStatus.SENT) {
      this.status = DeliveryStatus.DELIVERED;
      this.deliveredAt = new Date();
      await this.save();
    }
  }

  /**
   * Mark message as read
   */
  public async markAsRead(): Promise<void> {
    this.status = DeliveryStatus.READ;
    this.readAt = new Date();
    if (!this.deliveredAt) {
      this.deliveredAt = new Date();
    }
    await this.save();
  }

  /**
   * Get status icon representation
   */
  public getStatusIcon(): string {
    switch (this.status) {
      case DeliveryStatus.SENT:
        return '✓';  // Single gray tick
      case DeliveryStatus.DELIVERED:
        return '✓✓'; // Double gray tick
      case DeliveryStatus.READ:
        return '✓✓'; // Double blue tick (color handled in frontend)
      default:
        return '';
    }
  }
}

// Initialize the model
MessageStatus.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    messageId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'messages',
        key: 'id',
      },
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    status: {
      type: DataTypes.ENUM(...Object.values(DeliveryStatus)),
      defaultValue: DeliveryStatus.SENT,
    },
    deliveredAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'MessageStatus',
    tableName: 'message_statuses',
    timestamps: true,
    indexes: [
      { fields: ['messageId'] },
      { fields: ['userId'] },
      { unique: true, fields: ['messageId', 'userId'] },
    ],
  }
);

export default MessageStatus;