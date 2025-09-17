/**
 * User model definition using Sequelize
 * Represents users in the chat application
 */

import { 
  Model, 
  DataTypes, 
  Optional,
  Association,
  HasManyGetAssociationsMixin,
  HasManyAddAssociationMixin,
  HasManyCreateAssociationMixin
} from 'sequelize';
import { sequelize } from '../database/config';
import bcrypt from 'bcryptjs';

// User attributes interface
export interface UserAttributes {
  id: string;
  email: string;
  username: string;
  password: string;
  avatar?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'avatar' | 'bio' | 'isOnline' | 'lastSeen'> {}

// User model class
export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: string;
  declare email: string;
  declare username: string;
  declare password: string;
  declare avatar?: string;
  declare bio?: string;
  declare isOnline: boolean;
  declare lastSeen: Date;
  
  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Associations
  public readonly sentMessages?: any[];
  public readonly participations?: any[];
  public readonly refreshTokens?: any[];
  public readonly messageStatuses?: any[];

  // Association methods
  public getSentMessages!: HasManyGetAssociationsMixin<any>;
  public addSentMessage!: HasManyAddAssociationMixin<any, string>;
  public createSentMessage!: HasManyCreateAssociationMixin<any>;

  // Instance methods
  /**
   * Validate password
   */
  public async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  /**
   * Get public profile (without sensitive data)
   */
  public toPublicJSON() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      avatar: this.avatar,
      bio: this.bio,
      isOnline: this.isOnline,
      lastSeen: this.lastSeen,
      createdAt: this.createdAt,
    };
  }

  // Associations declarations
  public static associations: {
    sentMessages: Association<User, any>;
    participations: Association<User, any>;
    refreshTokens: Association<User, any>;
    messageStatuses: Association<User, any>;
  };
}

// Initialize the model
User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 30],
        is: /^[a-zA-Z0-9_]+$/,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: [0, 500],
      },
    },
    isOnline: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastSeen: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    indexes: [
      { fields: ['email'] },
      { fields: ['username'] },
    ],
    hooks: {
      // Hash password before saving
      beforeCreate: async (user: User) => {
        if (user.password) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
      },
      beforeUpdate: async (user: User) => {
        if (user.changed('password')) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
      },
    },
  }
);

export default User;