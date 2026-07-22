import express from "express";
import { upload } from "../middleware/upload.middleware";
import { uploadDocument } from "../controllers/document.controller";
import { searchDocument } from "../controllers/retrieval.controller";
import {
  chat,
} from "../controllers/chat.controller";

const router = express.Router();

router.post("/upload", upload.single("file"), uploadDocument);

router.post("/:documentId/search", searchDocument);

router.post(
  "/:documentId/chat",
  chat
);

export default router;