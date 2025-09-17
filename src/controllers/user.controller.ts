/**
 * User controller
 * Handles user-related operations
 */

import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { User } from '../models';
import { asyncHandler } from '../middleware/error.middleware';
import { io } from '../index';

class UserController {
  /**
   * Search users
   */
  searchUsers = asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Handle empty search query
    if (!q || q.toString().trim().length === 0) {
      res.json({
        success: true,
        data: [],
      });
      return;
    }

    const searchTerm = q.toString().toLowerCase();

    const users = await User.findAll({
      where: {
        [Op.and]: [
          { id: { [Op.ne]: userId } }, // Exclude current user
          {
            [Op.or]: [
              { username: { [Op.iLike]: `%${searchTerm}%` } },
              { email: { [Op.iLike]: `%${searchTerm}%` } },
            ],
          },
        ],
      },
      attributes: ['id', 'username', 'email', 'avatar', 'bio', 'isOnline', 'lastSeen'],
      limit: 20,
    });

    res.json({
      success: true,
      data: users,
    });
  });

  /**
   * Get user by ID
   */
  getUserById = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'email', 'avatar', 'bio', 'isOnline', 'lastSeen', 'createdAt'],
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({
      success: true,
      data: user,
    });
  });

  /**
   * Update user profile
   */
  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { username, bio, avatar } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const user = await User.findByPk(userId);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Check if username is taken
    if (username && username !== user.username) {
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) {
        res.status(400).json({ success: false, error: 'Username already taken' });
        return;
      }
    }

    // Update user
    if (username !== undefined) user.username = username;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;
    await user.save();

    res.json({
      success: true,
      data: user.toPublicJSON(),
    });
  });

  /**
   * Update online status
   */
  updateOnlineStatus = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { isOnline } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    await User.update(
      {
        isOnline,
        lastSeen: new Date(),
      },
      { where: { id: userId } }
    );

    // Emit status update to all connected users
    io.emit('userStatusUpdate', {
      userId,
      isOnline,
      lastSeen: new Date(),
    });

    res.json({
      success: true,
      message: 'Status updated successfully',
    });
  });

  /**
   * Get all users (for testing/admin)
   */
  getAllUsers = asyncHandler(async (req: Request, res: Response) => {
    const users = await User.findAll({
      attributes: ['id', 'username', 'email', 'avatar', 'bio', 'isOnline', 'lastSeen', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });

    res.json({
      success: true,
      data: users,
    });
  });
}

export const userController = new UserController();