import { Document } from "./document.model";
import { DocumentChunk } from "./document-chunk.model";

export function initModelAssociations() {
  Document.hasMany(DocumentChunk, {
    foreignKey: "document_id",
    as: "chunks",
  });

  DocumentChunk.belongsTo(Document, {
    foreignKey: "document_id",
    as: "document",
  });
}
