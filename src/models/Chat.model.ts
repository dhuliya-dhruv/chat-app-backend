/**
 * Chat model definition using Sequelize
 * Represents both one-to-one and group chats
 */

import { 
  Model, 
  DataTypes, 
  Optional,
  Association,
  HasManyGetAssociationsMixin,
  HasManyAddAssociationMixin,
  BelongsToManyGetAssociationsMixin
} from 'sequelize';
import { sequelize } from '../database/config';

// Chat attributes interface
export interface ChatAttributes {
  id: string;
  name?: string;
  isGroup: boolean;
  avatar?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface ChatCreationAttributes extends Optional<ChatAttributes, 'id' | 'name' | 'avatar' | 'isGroup'> {}

// Chat model class
export class Chat extends Model<ChatAttributes, ChatCreationAttributes> implements ChatAttributes {
  declare id: string;
  declare name?: string;
  declare isGroup: boolean;
  declare avatar?: string;
  
  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Associations
  public readonly participants?: any[];
  public readonly messages?: any[];

  // Association methods
  public getParticipants!: BelongsToManyGetAssociationsMixin<any>;
  public getMessages!: HasManyGetAssociationsMixin<any>;
  public addMessage!: HasManyAddAssociationMixin<any, string>;

  // Instance methods
  /**
   * Get chat display name
   */
  public getDisplayName(userId?: string): string {
    if (this.isGroup) {
      return this.name || 'Unnamed Group';
    }
    // For direct chats, return the other participant's name
    // This would need to be implemented with participant data
    return 'Direct Chat';
  }

  /**
   * Check if user is participant
   */
  public async isParticipant(userId: string): Promise<boolean> {
    const participants = await this.getParticipants();
    return participants.some((p: any) => p.id === userId);
  }

  // Associations declarations
  public static associations: {
    participants: Association<Chat, any>;
    messages: Association<Chat, any>;
  };
}

// Initialize the model
Chat.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        len: [0, 100],
      },
    },
    isGroup: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Chat',
    tableName: 'chats',
    timestamps: true,
    indexes: [
      { fields: ['createdAt'] },
    ],
  }
);

export default Chat;