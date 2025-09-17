'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Create enum type for delivery status
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_message_statuses_status" AS ENUM ('SENT', 'DELIVERED', 'READ');
    `);

    await queryInterface.createTable('message_statuses', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      messageId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'messages',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('SENT', 'DELIVERED', 'READ'),
        defaultValue: 'SENT',
      },
      deliveredAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      readAt: {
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
    await queryInterface.addIndex('message_statuses', ['messageId']);
    await queryInterface.addIndex('message_statuses', ['userId']);
    await queryInterface.addIndex('message_statuses', ['messageId', 'userId'], {
      unique: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('message_statuses');
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_message_statuses_status";
    `);
  }
};