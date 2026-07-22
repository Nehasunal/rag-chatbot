import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { DocumentChunk } from "../database/models/document-chunk.model";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

export async function splitIntoChunks(text: string): Promise<string[]> {
  return splitter.splitText(text);
}

export async function saveChunks(
  documentId: string,
  chunks: string[]
): Promise<DocumentChunk[]> {
  const records = chunks.map((chunk, index) => ({
    document_id: documentId,
    chunk_index: index,
    content: chunk,
  }));

  return DocumentChunk.bulkCreate(records);
}