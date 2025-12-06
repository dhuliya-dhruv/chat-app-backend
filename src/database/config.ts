/**
 * Sequelize database configuration
 * Initializes connection to PostgreSQL database
 */

import { Sequelize } from "sequelize";
import dotenv from "dotenv";
import { logger } from "../utils/logger";

dotenv.config();

// Extract database URL or build from components
const databaseUrl =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${
    process.env.DB_HOST || "localhost"
  }:${process.env.DB_PORT || 5432}/${process.env.DB_NAME}`;

// Initialize Sequelize instance
export const sequelize = new Sequelize(databaseUrl, {
  dialect: "postgres",
  logging:
    process.env.NODE_ENV === "development"
      ? (msg: string) => logger.debug(msg)
      : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: false,
  },
});

/**
 * Test database connection
 */
export const testConnection = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    logger.info("✅ Database connection established successfully");
  } catch (error) {
    logger.error("❌ Unable to connect to database:", error);
    throw error;
  }
};

/**
 * Sync database models
 */
export const syncDatabase = async (force = false): Promise<void> => {
  try {
    await sequelize.sync({ force });
    logger.info(`✅ Database synchronized ${force ? "(forced)" : ""}`);
  } catch (error) {
    logger.error("❌ Database synchronization failed:", error);
    throw error;
  }
};
