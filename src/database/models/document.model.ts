import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../sequelize";

export enum DocumentStatus {
    UPLOADED = "UPLOADED",
    EXTRACTING = "EXTRACTING",
    EXTRACTED = "EXTRACTED",
    EMBEDDING = "EMBEDDING",
    READY = "READY",
    FAILED = "FAILED",
}

interface DocumentAttributes {
  id: string;
  file_name: string;
  s3_key: string;
  status: DocumentStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

interface DocumentCreationAttributes
  extends Optional<DocumentAttributes, "id" | "status"> {}

export class Document
  extends Model<DocumentAttributes, DocumentCreationAttributes>
  implements DocumentAttributes
{
  public id!: string;
  public file_name!: string;
  public s3_key!: string;
  public status!: DocumentStatus;

  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Document.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    file_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    s3_key: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    status: {
      type: DataTypes.ENUM(...Object.values(DocumentStatus)),
      allowNull: false,
      defaultValue: DocumentStatus.UPLOADED,
    },
  },
  {
    sequelize,
    tableName: "documents",
  }
);
