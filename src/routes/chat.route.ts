import { Router } from "express";
import { chatWithKnowledgeBaseController } from "../controllers/knowledge-base-chat.controller";

const router = Router();

router.post("/", chatWithKnowledgeBaseController);

export default router;
