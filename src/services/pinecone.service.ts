import {
  Pinecone,
  PineconeRecord,
  RecordMetadata,
} from "@pinecone-database/pinecone";

export interface ChunkVector {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  fileName: string;
  embedding: number[];
}

interface ChunkMetadata extends RecordMetadata {
  document_id: string;
  chunk_id: string;
  chunk_index: number;
  content: string;
  file_name: string;
}
export interface RetrievedChunk {
  vectorId: string;
  score: number;
  documentId: string;
  chunkId: string;
  chunkIndex: number;
  text: string;
  fileName: string;
}

const UPSERT_BATCH_SIZE = 100;

function getPineconeIndex() {
  const apiKey = process.env.PINECONE_API_KEY;
  const indexName = process.env.PINECONE_INDEX_NAME;

  if (!apiKey) {
    throw new Error("PINECONE_API_KEY is required");
  }

  if (!indexName) {
    throw new Error("PINECONE_INDEX_NAME is required");
  }

  const pinecone = new Pinecone({ apiKey });
  return pinecone.index<ChunkMetadata>({ name: indexName });
}

export async function upsertChunks(chunks: ChunkVector[]): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  const dimension = chunks[0].embedding.length;
  if (dimension === 0) {
    throw new Error("Cannot store an empty embedding in Pinecone.");
  }

  if (chunks.some((chunk) => chunk.embedding.length !== dimension)) {
    throw new Error(
      "All embeddings in a Pinecone upsert must have the same dimension."
    );
  }

  const index = getPineconeIndex();
  const namespace = process.env.PINECONE_NAMESPACE;

  const records: PineconeRecord<ChunkMetadata>[] = chunks.map((chunk) => ({
    id: chunk.id,
    values: chunk.embedding,
    metadata: {
      document_id: chunk.documentId,
      chunk_id: chunk.id,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      file_name: chunk.fileName,
    },
  }));

  for (let start = 0; start < records.length; start += UPSERT_BATCH_SIZE) {
    await index.upsert({
      records: records.slice(start, start + UPSERT_BATCH_SIZE),
      ...(namespace ? { namespace } : {}),
    });
  }
}

export async function searchDocumentChunks(
  queryVector: number[],
  documentIds: string[],
  topK = 5
): Promise<RetrievedChunk[]> {
  if (!queryVector.length) {
    throw new Error("Query vector cannot be empty");
  }

  if (documentIds.length === 0) {
    throw new Error("At least one searchable document is required");
  }

  if (!Number.isInteger(topK) || topK < 1 || topK > 50) {
    throw new Error("topK must be between 1 and 50");
  }

  const index = getPineconeIndex();
  const namespace = process.env.PINECONE_NAMESPACE;

  const result = await index.query({
    vector: queryVector,
    topK,
    includeMetadata: true,
    includeValues: false,
    ...(namespace ? { namespace } : {}),

    filter: {
      document_id: {
        $in: documentIds,
      },
    },
  });

  return (result.matches ?? []).map((match) => {
    const metadata = match.metadata;

    if (
      !metadata ||
      typeof metadata.document_id !== "string" ||
      typeof metadata.chunk_id !== "string" ||
      typeof metadata.chunk_index !== "number" ||
      typeof metadata.content !== "string" ||
      typeof metadata.file_name !== "string"
    ) {
      throw new Error(`Invalid Pinecone metadata for vector ${match.id}`);
    }

    return {
      vectorId: match.id,
      score: match.score ?? 0,
      documentId: metadata.document_id,
      chunkId: metadata.chunk_id,
      chunkIndex: metadata.chunk_index,
      text: metadata.content,
      fileName: metadata.file_name,
    };
  });
}
