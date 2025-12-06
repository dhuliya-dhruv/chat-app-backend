/**
 * Database seed script
 * Creates demo users and chats for testing
 */

import dotenv from "dotenv";
import { sequelize, testConnection } from "./config";
import { User, Chat, ChatParticipant, Message, MessageStatus } from "../models";
import { DeliveryStatus } from "../models/MessageStatus.model";
import { MessageType } from "../models/Message.model";
import { logger } from "../utils/logger";
import { Op } from "sequelize";

dotenv.config();

const seedDatabase = async () => {
  try {
    logger.info("🌱 Starting database seed...");

    // Test connection
    await testConnection();

    // Clear existing data (optional - be careful in production!)
    if (process.env.NODE_ENV === "development") {
      logger.info("🧹 Clearing existing data...");
      await MessageStatus.destroy({ where: {} });
      await Message.destroy({ where: {} });
      await ChatParticipant.destroy({ where: {} });
      await Chat.destroy({ where: {} });
      await User.destroy({ where: {} });
    }

    // Create demo users with individualHooks to trigger password hashing
    const users = await User.bulkCreate(
      [
        {
          email: "john@example.com",
          username: "john_doe",
          password: "password123",
          bio: "Hey there! I am using WhatsApp.",
          isOnline: false,
        },
        {
          email: "jane@example.com",
          username: "jane_smith",
          password: "password123",
          bio: "Available",
          isOnline: false,
        },
        {
          email: "bob@example.com",
          username: "bob_wilson",
          password: "password123",
          bio: "Busy",
          isOnline: false,
        },
        {
          email: "alice@example.com",
          username: "alice_wonder",
          password: "password123",
          bio: "In a meeting",
          isOnline: false,
        },
        {
          email: "charlie@example.com",
          username: "charlie_brown",
          password: "password123",
          bio: "Living the dream!",
          isOnline: false,
        },
      ],
      { individualHooks: true }
    );

    logger.info(`✅ Created ${users.length} demo users`);

    // Create direct chats
    const directChat1 = await Chat.create({
      isGroup: false,
    });

    await ChatParticipant.bulkCreate([
      { chatId: directChat1.id, userId: users[0].id, isAdmin: false },
      { chatId: directChat1.id, userId: users[1].id, isAdmin: false },
    ]);

    const directChat2 = await Chat.create({
      isGroup: false,
    });

    await ChatParticipant.bulkCreate([
      { chatId: directChat2.id, userId: users[0].id, isAdmin: false },
      { chatId: directChat2.id, userId: users[2].id, isAdmin: false },
    ]);

    logger.info("✅ Created direct chats");

    // Create group chats
    const groupChat1 = await Chat.create({
      name: "Project Team",
      isGroup: true,
    });

    await ChatParticipant.bulkCreate([
      { chatId: groupChat1.id, userId: users[0].id, isAdmin: true },
      { chatId: groupChat1.id, userId: users[1].id, isAdmin: false },
      { chatId: groupChat1.id, userId: users[2].id, isAdmin: false },
      { chatId: groupChat1.id, userId: users[3].id, isAdmin: false },
    ]);

    const groupChat2 = await Chat.create({
      name: "Friends Forever",
      isGroup: true,
    });

    await ChatParticipant.bulkCreate([
      { chatId: groupChat2.id, userId: users[1].id, isAdmin: true },
      { chatId: groupChat2.id, userId: users[0].id, isAdmin: false },
      { chatId: groupChat2.id, userId: users[3].id, isAdmin: false },
      { chatId: groupChat2.id, userId: users[4].id, isAdmin: false },
    ]);

    logger.info("✅ Created group chats");

    // Create sample messages in direct chat 1
    const messages1 = await Message.bulkCreate([
      {
        content: "Hey Jane! How are you?",
        type: MessageType.TEXT,
        chatId: directChat1.id,
        senderId: users[0].id,
      },
      {
        content: "Hi John! I'm doing great, thanks for asking!",
        type: MessageType.TEXT,
        chatId: directChat1.id,
        senderId: users[1].id,
      },
      {
        content: "Are we still on for the meeting tomorrow?",
        type: MessageType.TEXT,
        chatId: directChat1.id,
        senderId: users[0].id,
      },
      {
        content: "Yes, absolutely! 10 AM sharp.",
        type: MessageType.TEXT,
        chatId: directChat1.id,
        senderId: users[1].id,
      },
    ]);

    // Create message statuses for direct chat 1
    for (const message of messages1) {
      const recipientId =
        message.senderId === users[0].id ? users[1].id : users[0].id;
      await MessageStatus.create({
        messageId: message.id,
        userId: recipientId,
        status: DeliveryStatus.READ,
        deliveredAt: new Date(),
        readAt: new Date(),
      });
    }

    // Create sample messages in group chat 1
    const groupMessages = await Message.bulkCreate([
      {
        content: "Good morning team!",
        type: MessageType.TEXT,
        chatId: groupChat1.id,
        senderId: users[0].id,
      },
      {
        content: "Morning John!",
        type: MessageType.TEXT,
        chatId: groupChat1.id,
        senderId: users[1].id,
      },
      {
        content: "Hey everyone!",
        type: MessageType.TEXT,
        chatId: groupChat1.id,
        senderId: users[2].id,
      },
      {
        content: "Let's discuss the new project requirements",
        type: MessageType.TEXT,
        chatId: groupChat1.id,
        senderId: users[0].id,
      },
      {
        content: "Sure, I have some ideas to share",
        type: MessageType.TEXT,
        chatId: groupChat1.id,
        senderId: users[3].id,
      },
    ]);

    // Create message statuses for group messages
    for (const message of groupMessages) {
      const participants = await ChatParticipant.findAll({
        where: {
          chatId: groupChat1.id,
          userId: { [Op.ne]: message.senderId },
        },
      });

      for (const participant of participants) {
        await MessageStatus.create({
          messageId: message.id,
          userId: participant.userId,
          status: DeliveryStatus.DELIVERED,
          deliveredAt: new Date(),
        });
      }
    }

    logger.info("✅ Created sample messages");

    logger.info("🎉 Database seeding completed successfully!");
    logger.info("Demo users:");
    logger.info("  - john@example.com / password123");
    logger.info("  - jane@example.com / password123");
    logger.info("  - bob@example.com / password123");
    logger.info("  - alice@example.com / password123");
    logger.info("  - charlie@example.com / password123");

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error("❌ Database seeding failed:", error);
    await sequelize.close();
    process.exit(1);
  }
};

// Run seed if called directly
if (require.main === module) {
  seedDatabase();
}

export default seedDatabase;
