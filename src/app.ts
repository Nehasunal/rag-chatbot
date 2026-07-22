import express from 'express';
import cors from 'cors';
import { initModelAssociations } from "./database/models/associations";
import healthRoute from "./routes/health.route";
import uploadRoute from './routes/document.route';
import chatRoute from "./routes/chat.route";

const app = express();

initModelAssociations();

app.use(cors())

app.use(express.json({ limit: "16kb" }))

app.use("/health", healthRoute);
app.use("/upload", uploadRoute);
app.use("/api/v1/chat", chatRoute);

export default app;
