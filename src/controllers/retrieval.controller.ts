import { Request, Response } from "express";
import { retrieveRelevantChunks } from "../services/retrieval.service";

interface SearchRequestBody {
  question?: unknown;
  topK?: unknown;
}

const MAX_QUESTION_LENGTH = 2_000;

export async function searchDocument(
  req: Request<{ documentId: string }, unknown, SearchRequestBody>,
  res: Response
): Promise<Response> {
  try {
    const { documentId } = req.params;
    const { question, topK = 5 } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "question must be a non-empty string",
      });
    }

    const normalizedQuestion = question
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .trim();

    if (normalizedQuestion.length > MAX_QUESTION_LENGTH) {
      return res.status(400).json({
        message: `question must not exceed ${MAX_QUESTION_LENGTH} characters`,
      });
    }

    if (typeof topK !== "number") {
      return res.status(400).json({
        message: "topK must be a number",
      });
    }

    const result = await retrieveRelevantChunks(
      documentId,
      normalizedQuestion,
      topK
    );

    return res.status(200).json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Retrieval failed";

    if (message === "Document not found") {
      return res.status(404).json({ message });
    }

    if (
      message.startsWith("Document is not searchable") ||
      message === "Question is required" ||
      message.startsWith("topK must")
    ) {
      return res.status(400).json({ message });
    }

    console.error({
      message: "Document retrieval failed",
      error,
    });

    return res.status(500).json({
      message: "Unable to search the document",
    });
  }
}
