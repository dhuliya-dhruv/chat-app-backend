'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Create enum type for message types
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_messages_type" AS ENUM ('TEXT', 'IMAGE', 'FILE', 'SYSTEM');
    `);

    await queryInterface.createTable('messages', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      type: {
        type: Sequelize.ENUM('TEXT', 'IMAGE', 'FILE', 'SYSTEM'),
        defaultValue: 'TEXT',
      },
      chatId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'chats',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      senderId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      editedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });

    // Add indexes
    await queryInterface.addIndex('messages', ['chatId', 'createdAt']);
    await queryInterface.addIndex('messages', ['senderId']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('messages');
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_messages_type";
    `);
  }
};