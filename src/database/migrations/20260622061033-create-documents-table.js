'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('documents', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },

      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },

      s3_key: {
        type: Sequelize.STRING(500),
        allowNull: false
      },

      status: {
        type: Sequelize.STRING(50),
        allowNull: false
      },

      created_at: {
        allowNull: false,
        type: Sequelize.DATE
      },

      updated_at: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('documents');
  }
};