import {
  retrieveKnowledgeBaseChunks,
} from "./retrieval.service";

import {
  AnswerCitation,
  llmService,
} from "./llm.service";
import {
  Document,
  DocumentStatus,
} from "../database/models/document.model";

export interface ChatResult {
  searchedDocumentIds: string[];
  question: string;
  answer: string;
  citations: AnswerCitation[];
  grounded: boolean;
}

export async function chatWithKnowledgeBase(
  question: string,
  topK?: number,
  documentIds?: string[]
): Promise<ChatResult> {
  const normalizedQuestion = question.trim();

  if (!normalizedQuestion) {
    throw new Error("Question is required");
  }

  const retrievalResult =
    await retrieveKnowledgeBaseChunks(
      normalizedQuestion,
      topK,
      documentIds
    );

  if (retrievalResult.matches.length === 0) {
    return {
      searchedDocumentIds: retrievalResult.documentIds,
      question: retrievalResult.question,
      answer:
        "I could not find enough relevant information in the available documents to answer the question.",
      citations: [],
      grounded: false,
    };
  }

  const generatedResult =
    await llmService.generateGroundedAnswer({
      question: retrievalResult.question,
      chunks: retrievalResult.matches,
    });

  return {
    searchedDocumentIds: retrievalResult.documentIds,
    question: retrievalResult.question,
    answer: generatedResult.answer,
    citations: generatedResult.citations,
    grounded: true,
  };
}

export async function chatWithDocument(
  documentId: string,
  question: string,
  topK?: number
): Promise<ChatResult> {
  const document = await Document.findByPk(documentId);

  if (!document) {
    throw new Error("Document not found");
  }

  if (document.status !== DocumentStatus.READY) {
    throw new Error(
      `Document is not searchable. Current status: ${document.status}`
    );
  }

  return chatWithKnowledgeBase(question, topK, [documentId]);
}
