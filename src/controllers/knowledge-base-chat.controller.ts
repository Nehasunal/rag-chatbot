import { Request, Response } from "express";
import { validate as isUuid } from "uuid";
import { chatWithKnowledgeBase } from "../services/chat.service";

interface KnowledgeBaseChatBody {
  question?: unknown;
  topK?: unknown;
  documentIds?: unknown;
}

const MAX_QUESTION_LENGTH = 2_000;
const MAX_SELECTED_DOCUMENTS = 100;

export async function chatWithKnowledgeBaseController(
  req: Request<unknown, unknown, KnowledgeBaseChatBody>,
  res: Response
): Promise<Response> {
  try {
    const { question, topK, documentIds } = req.body;

    if (typeof question !== "string") {
      return res.status(400).json({ message: "question must be a string" });
    }

    const normalizedQuestion = question
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .trim();

    if (!normalizedQuestion) {
      return res.status(400).json({ message: "question is required" });
    }

    if (normalizedQuestion.length > MAX_QUESTION_LENGTH) {
      return res.status(400).json({
        message: `question must not exceed ${MAX_QUESTION_LENGTH} characters`,
      });
    }

    if (
      topK !== undefined &&
      (typeof topK !== "number" || !Number.isInteger(topK))
    ) {
      return res.status(400).json({ message: "topK must be an integer" });
    }

    let validatedDocumentIds: string[] | undefined;

    if (documentIds !== undefined) {
      if (!Array.isArray(documentIds) || documentIds.length === 0) {
        return res.status(400).json({
          message: "documentIds must be a non-empty array when provided",
        });
      }

      if (documentIds.length > MAX_SELECTED_DOCUMENTS) {
        return res.status(400).json({
          message: `documentIds must contain at most ${MAX_SELECTED_DOCUMENTS} values`,
        });
      }

      if (
        documentIds.some(
          (documentId) => typeof documentId !== "string" || !isUuid(documentId)
        )
      ) {
        return res.status(400).json({
          message: "every documentId must be a valid UUID",
        });
      }

      validatedDocumentIds = Array.from(new Set(documentIds as string[]));
    }

    const result = await chatWithKnowledgeBase(
      normalizedQuestion,
      topK as number | undefined,
      validatedDocumentIds
    );

    return res.status(200).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chat failed";

    if (
      message === "No searchable documents are available" ||
      message.startsWith("One or more selected documents")
    ) {
      return res.status(404).json({ message });
    }

    if (message === "Question is required" || message.startsWith("topK must")) {
      return res.status(400).json({ message });
    }

    console.error("Knowledge-base chat failed", { error });
    return res.status(500).json({
      message: "Unable to answer the question at this time",
    });
  }
}
