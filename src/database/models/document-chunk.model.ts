import {
  DataTypes,
  Model,
  Optional,
} from "sequelize";

import { sequelize } from "../sequelize";

export enum EmbeddingStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

interface DocumentChunkAttributes {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  vector_id?: string | null;
  embedding_status: EmbeddingStatus;

  createdAt?: Date;
  updatedAt?: Date;
}

interface DocumentChunkCreationAttributes
  extends Optional<
    DocumentChunkAttributes,
    "id" | "vector_id" | "embedding_status"
  > {}

export class DocumentChunk
  extends Model<
    DocumentChunkAttributes,
    DocumentChunkCreationAttributes
  >
  implements DocumentChunkAttributes
{
  declare id: string;
  declare document_id: string;
  declare chunk_index: number;
  declare content: string;
  declare vector_id: string | null;
  declare embedding_status: EmbeddingStatus;

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

DocumentChunk.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    document_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    chunk_index: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    vector_id: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    embedding_status: {
      type: DataTypes.ENUM(
        ...Object.values(EmbeddingStatus)
      ),
      allowNull: false,
      defaultValue: EmbeddingStatus.PENDING,
    },
  },
  {
    sequelize,
    tableName: "document_chunks",
    underscored: true,
  }
);
