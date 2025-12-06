/**
 * JWT utility functions for token generation and verification
 * Implements access token and refresh token pattern
 */

import jwt, { Secret } from "jsonwebtoken";
import { RefreshToken } from "../models";
import { logger } from "./logger";

interface TokenPayload {
  userId: string;
  email: string;
  username: string;
}

/**
 * Generate access token (short-lived)
 */
export const generateAccessToken = (payload: TokenPayload): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined");
  }
  return jwt.sign(
    payload,
    secret as string,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
    } as jwt.SignOptions
  );
};

/**
 * Generate refresh token (long-lived)
 */
export const generateRefreshToken = async (userId: string): Promise<string> => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error("JWT_REFRESH_SECRET is not defined");
  }
  const token = jwt.sign(
    { userId },
    secret as string,
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d",
    } as jwt.SignOptions
  );

  // Calculate expiry date
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

  // Store refresh token in database
  await RefreshToken.create({
    token,
    userId,
    expiresAt,
  });

  return token;
};

/**
 * Verify access token
 */
export const verifyAccessToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined");
  }

  try {
    return jwt.verify(token, secret) as TokenPayload;
  } catch (error) {
    logger.error("Access token verification failed:", error);
    throw new Error("Invalid or expired access token");
  }
};

/**
 * Verify refresh token
 */
export const verifyRefreshToken = async (token: string): Promise<string> => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error("JWT_REFRESH_SECRET is not defined");
  }

  try {
    // Verify JWT signature
    const decoded = jwt.verify(token, secret) as { userId: string };

    // Check if token exists in database and is not expired
    const storedToken = await RefreshToken.findOne({
      where: { token },
    });

    if (!storedToken) {
      throw new Error("Refresh token not found");
    }

    if (storedToken.expiresAt < new Date()) {
      // Delete expired token
      await storedToken.destroy();
      throw new Error("Refresh token expired");
    }

    return decoded.userId;
  } catch (error) {
    logger.error("Refresh token verification failed:", error);
    throw new Error("Invalid or expired refresh token");
  }
};

/**
 * Revoke refresh token
 */
export const revokeRefreshToken = async (token: string): Promise<void> => {
  try {
    await RefreshToken.destroy({
      where: { token },
    });
  } catch (error) {
    logger.error("Failed to revoke refresh token:", error);
  }
};

/**
 * Revoke all refresh tokens for a user
 */
export const revokeAllUserTokens = async (userId: string): Promise<void> => {
  try {
    await RefreshToken.destroy({
      where: { userId },
    });
  } catch (error) {
    logger.error("Failed to revoke all user tokens:", error);
  }
};
