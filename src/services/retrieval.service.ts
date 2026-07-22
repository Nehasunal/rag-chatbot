import {
  Document,
  DocumentStatus,
} from "../database/models/document.model";
import { Op } from "sequelize";

import { embeddingService } from "./embedding.service";

import {
  RetrievedChunk,
  searchDocumentChunks,
} from "./pinecone.service";

export interface RetrievalResult {
  documentId: string;
  question: string;
  matches: RetrievedChunk[];
  totalCandidates: number;
  minimumScore: number;
}

export interface KnowledgeBaseRetrievalResult {
  documentIds: string[];
  question: string;
  matches: RetrievedChunk[];
  totalCandidates: number;
  minimumScore: number;
}

export async function retrieveRelevantChunks(
  documentId: string,
  question: string,
  requestedTopK?: number
): Promise<RetrievalResult> {
  const document = await Document.findByPk(documentId);

  if (!document) {
    throw new Error("Document not found");
  }

  if (document.status !== DocumentStatus.READY) {
    throw new Error(
      `Document is not searchable. Current status: ${document.status}`
    );
  }

  const result = await retrieveKnowledgeBaseChunks(
    question,
    requestedTopK,
    [documentId]
  );

  return {
    documentId,
    question: result.question,
    matches: result.matches,
    totalCandidates: result.totalCandidates,
    minimumScore: result.minimumScore,
  };
}

export async function retrieveKnowledgeBaseChunks(
  question: string,
  requestedTopK?: number,
  requestedDocumentIds?: string[]
): Promise<KnowledgeBaseRetrievalResult> {
  const normalizedQuestion = question.trim();

  if (!normalizedQuestion) {
    throw new Error("Question is required");
  }

  const retrievalTopK =
    requestedTopK ??
    Number(process.env.RETRIEVAL_TOP_K ?? 8);

  const minimumScore = Number(
    process.env.RETRIEVAL_MIN_SCORE ?? 0.65
  );

  const maximumContextChunks = Number(
    process.env.RETRIEVAL_MAX_CONTEXT_CHUNKS ?? 5
  );

  validateRetrievalConfiguration(
    retrievalTopK,
    minimumScore,
    maximumContextChunks
  );

  const uniqueRequestedIds = requestedDocumentIds
    ? Array.from(new Set(requestedDocumentIds))
    : undefined;

  const documents = await Document.findAll({
    attributes: ["id"],
    where: {
      status: DocumentStatus.READY,
      ...(uniqueRequestedIds
        ? { id: { [Op.in]: uniqueRequestedIds } }
        : {}),
    },
  });

  if (documents.length === 0) {
    throw new Error("No searchable documents are available");
  }

  if (
    uniqueRequestedIds &&
    documents.length !== uniqueRequestedIds.length
  ) {
    throw new Error(
      "One or more selected documents do not exist or are not ready"
    );
  }

  const searchableDocumentIds = documents.map((document) => document.id);

  const queryEmbedding =
    await embeddingService.generateQueryEmbedding(
      normalizedQuestion
    );

  const candidates = await searchDocumentChunks(
    queryEmbedding,
    searchableDocumentIds,
    retrievalTopK
  );

  const relevantMatches = candidates
    .filter((candidate) => {
      return candidate.score >= minimumScore;
    })
    .sort((first, second) => {
      return second.score - first.score;
    })
    .slice(0, maximumContextChunks);

  return {
    documentIds: searchableDocumentIds,
    question: normalizedQuestion,
    matches: relevantMatches,
    totalCandidates: candidates.length,
    minimumScore,
  };
}

function validateRetrievalConfiguration(
  topK: number,
  minimumScore: number,
  maximumContextChunks: number
): void {
  if (
    !Number.isInteger(topK) ||
    topK < 1 ||
    topK > 50
  ) {
    throw new Error(
      "topK must be an integer between 1 and 50"
    );
  }

  if (
    Number.isNaN(minimumScore) ||
    minimumScore < -1 ||
    minimumScore > 1
  ) {
    throw new Error(
      "RETRIEVAL_MIN_SCORE must be between -1 and 1"
    );
  }

  if (
    !Number.isInteger(maximumContextChunks) ||
    maximumContextChunks < 1 ||
    maximumContextChunks > topK
  ) {
    throw new Error(
      "RETRIEVAL_MAX_CONTEXT_CHUNKS must be between 1 and topK"
    );
  }
}
