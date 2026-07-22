"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("document_chunks", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },

      document_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "documents",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },

      chunk_index: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },

      content: {
        type: Sequelize.TEXT,
        allowNull: false,
      },

      embedding_status: {
        type: Sequelize.ENUM(
          "PENDING",
          "PROCESSING",
          "COMPLETED",
          "FAILED"
        ),
        allowNull: false,
        defaultValue: "PENDING",
      },
      
      vector_id: {
          type: Sequelize.STRING,
          allowNull: true
      },

      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },

      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("document_chunks", ["document_id"]);

    await queryInterface.addIndex("document_chunks", [
      "document_id",
      "chunk_index",
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("document_chunks");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_document_chunks_embedding_status";'
    );
  },
};