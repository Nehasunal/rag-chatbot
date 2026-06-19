import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.json({
    status: "OK",
    service: "PDF RAG Chatbot (TypeScript)",
  });
});

export default router;