import { Request, Response } from "express";
import { uploadFileToS3 } from "../services/s3.service";
import { sendToQueue } from "../services/sqs.service";
import { Document } from "../database/models/document.model";
import { DocumentStatus } from "../database/models/document.model";
import { v4 as uuidv4 } from "uuid";

export async function uploadDocument(req: Request, res: Response) {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const documentId = uuidv4();
    const s3Key = `uploads/${documentId}-${file.originalname}`;

    // 1. Upload to S3
    await uploadFileToS3(file.buffer, s3Key, file.mimetype);

    // 2. Create DB record
    await Document.create({
      id: documentId,
      file_name: file.originalname,
      s3_key: s3Key,
      status: DocumentStatus.UPLOADED,
    });

    // 3. Send SQS message
    await sendToQueue({
      documentId,
      s3Key,
    });

    return res.json({
      documentId,
      message: "Upload successful, processing started",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
