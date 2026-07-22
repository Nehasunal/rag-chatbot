import { Request, Response } from "express";
import { chatWithDocument } from "../services/chat.service";

interface ChatRequestBody {
  question?: string;
  topK?: number;
}

export async function chat(
  req: Request<
    { documentId: string },
    unknown,
    ChatRequestBody
  >,
  res: Response
): Promise<Response> {
  try {
    const { documentId } = req.params;
    const { question, topK = 5 } = req.body;

    if (!question?.trim()) {
      return res.status(400).json({
        message: "question is required",
      });
    }

    const result = await chatWithDocument(
      documentId,
      question,
      topK
    );

    return res.status(200).json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Chat request failed";

    if (message === "Document not found") {
      return res.status(404).json({
        message,
      });
    }

    if (
      message === "Question is required" ||
      message.startsWith(
        "Document is not searchable"
      ) ||
      message.startsWith("topK must")
    ) {
      return res.status(400).json({
        message,
      });
    }

    console.error({
      message: "Document chat failed",
      error,
    });

    return res.status(500).json({
      message:
        "Unable to answer the question at this time",
    });
  }
}
