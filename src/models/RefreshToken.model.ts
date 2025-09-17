/**
 * RefreshToken model definition using Sequelize
 * Stores refresh tokens for JWT authentication
 */

import { 
  Model, 
  DataTypes, 
  Optional
} from 'sequelize';
import { sequelize } from '../database/config';

// RefreshToken attributes interface
export interface RefreshTokenAttributes {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Optional attributes for creation
export interface RefreshTokenCreationAttributes extends Optional<RefreshTokenAttributes, 'id'> {}

// RefreshToken model class
export class RefreshToken extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes> implements RefreshTokenAttributes {
  public id!: string;
  public token!: string;
  public userId!: string;
  public expiresAt!: Date;
  
  // Timestamps
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Instance methods
  /**
   * Check if token is expired
   */
  public isExpired(): boolean {
    return this.expiresAt < new Date();
  }

  /**
   * Revoke token (delete it)
   */
  public async revoke(): Promise<void> {
    await this.destroy();
  }
}

// Initialize the model
RefreshToken.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    token: {
      type: DataTypes.STRING(500),
      allowNull: false,
      unique: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'RefreshToken',
    tableName: 'refresh_tokens',
    timestamps: true,
    indexes: [
      { fields: ['token'] },
      { fields: ['userId'] },
    ],
  }
);

export default RefreshToken;