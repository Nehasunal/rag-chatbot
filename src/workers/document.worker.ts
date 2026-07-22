import "dotenv/config";
import { sequelize } from "../database/sequelize";
import { initModelAssociations } from "../database/models/associations";
import { Document, DocumentStatus } from "../database/models/document.model";
import {
  DocumentChunk,
  EmbeddingStatus,
} from "../database/models/document-chunk.model";
import {
  receiveMessages,
  deleteMessage,
} from "../services/sqs.service";
import { downloadFileFromS3 } from "../services/s3.service";
import { extractTextFromPdf } from "../services/pdf.service";
import { saveChunks, splitIntoChunks } from "../services/chunk.service";
import { embeddingService } from "../services/embedding.service";
import { upsertChunks } from "../services/pinecone.service";

async function processDocument(message: any): Promise<void> {
  const body = JSON.parse(message.Body);

  const { documentId } = body;

  console.log(`Processing document: ${documentId}`);

  const document = await Document.findByPk(documentId);

  if (!document) {
    throw new Error(`Document ${documentId} not found`);
  }

  // Prevent duplicate processing
  if (document.status === DocumentStatus.READY) {
    console.log(`Document ${documentId} is already processed.`);
    return;
  }

  try {
    // Update status
    document.status = DocumentStatus.EXTRACTING;
    await document.save();

    // Download PDF from S3
    const pdfBuffer = await downloadFileFromS3(document.s3_key);

    console.log("PDF downloaded successfully.");

    // Extract text
    const extractedText = await extractTextFromPdf(pdfBuffer);

    console.log("========== Extracted Text ==========");
    console.log(extractedText);
    console.log("====================================");
    const chunks = await splitIntoChunks(extractedText);

    console.log(`Generated ${chunks.length} chunks`);

    document.status = DocumentStatus.EMBEDDING;
    await document.save();

    const savedChunks = await saveChunks(document.id, chunks);

    await Promise.all(
      savedChunks.map((chunk) =>
        chunk.update({ embedding_status: EmbeddingStatus.PROCESSING })
      )
    );

    console.log(`Generating embeddings for ${savedChunks.length} chunks...`);
    const embeddings = await embeddingService.generateEmbeddings(
      savedChunks.map((chunk) => chunk.content)
    );

    if (embeddings.length !== savedChunks.length) {
      throw new Error(
        `Expected ${savedChunks.length} embeddings, received ${embeddings.length}.`
      );
    }

    console.log(`Storing ${savedChunks.length} embeddings in Pinecone...`);
    await upsertChunks(
      savedChunks.map((chunk, index) => ({
        id: chunk.id,
        documentId: document.id,
        chunkIndex: chunk.chunk_index,
        content: chunk.content,
        fileName: document.file_name,
        embedding: embeddings[index],
      }))
    );

    await Promise.all(
      savedChunks.map((chunk) =>
        chunk.update({
          embedding_status: EmbeddingStatus.COMPLETED,
          vector_id: chunk.id,
        })
      )
    );

    console.log(`Stored ${savedChunks.length} embeddings in Pinecone.`);

    // Update status
    document.status = DocumentStatus.READY;
    await document.save();

    console.log(`Document ${documentId} processed successfully.`);
  } catch (error) {
    await DocumentChunk.update(
      { embedding_status: EmbeddingStatus.FAILED },
      {
        where: {
          document_id: document.id,
          embedding_status: EmbeddingStatus.PROCESSING,
        },
      }
    );

    document.status = DocumentStatus.FAILED;
    await document.save();

    console.error(`Failed to process document ${documentId}`, error);

    throw error;
  }
}

async function startWorker() {
  initModelAssociations();
  await sequelize.authenticate();

  console.log("Worker started");

  while (true) {
    const response = await receiveMessages();

    if (!response.Messages?.length) {
      continue;
    }

    const message = response.Messages[0];

    try {
      await processDocument(message);

      await deleteMessage(message.ReceiptHandle!);
    } catch (err) {
      console.error(err);
    }
  }
}

startWorker();
