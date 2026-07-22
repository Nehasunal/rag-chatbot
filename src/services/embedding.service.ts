import { GoogleGenAI } from "@google/genai";

export class EmbeddingService {
  private readonly provider: string;
  private readonly gemini: GoogleGenAI;
  private readonly outputDimension: number;

  constructor() {
    this.provider = process.env.EMBEDDING_PROVIDER || "gemini";
    this.outputDimension = this.parseOutputDimension(
      process.env.EMBEDDING_DIMENSION
    );

    this.gemini = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
    });
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    switch (this.provider) {
      case "gemini":
        return this.generateGeminiEmbeddings(texts);

      case "voyage":
        throw new Error("Voyage embedding provider is not implemented yet.");

      case "openai":
        throw new Error("OpenAI embedding provider is not implemented yet.");

      default:
        throw new Error(`Unsupported embedding provider: ${this.provider}`);
    }
  }

  /**
   * Gemini embedding implementation
   */
  private async generateGeminiEmbeddings(
    texts: string[]
  ): Promise<number[][]> {
    const embeddings: number[][] = [];

    for (const text of texts) {
      const response = await this.gemini.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality: this.outputDimension,
        },
      });

      const values = response.embeddings?.[0]?.values ?? [];

      if (values.length !== this.outputDimension) {
        throw new Error(
          `Document embedding dimension mismatch. Expected ${this.outputDimension}, received ${values.length}`
        );
      }

      embeddings.push(this.normalize(values));
    }

    return embeddings;
  }

  async generateQueryEmbedding(question: string): Promise<number[]> {
    const cleanedQuestion = question
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanedQuestion) {
      throw new Error("Question cannot be empty");
    }

    const response = await this.gemini.models.embedContent({
      model: "gemini-embedding-001",
      contents: cleanedQuestion,
      config: {
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: this.outputDimension,
      },
    });

    const values = response.embeddings?.[0]?.values;

    if (!values?.length) {
      throw new Error("Gemini returned an empty query embedding");
    }

    if (values.length !== this.outputDimension) {
      throw new Error(
        `Query embedding dimension mismatch. Expected ${this.outputDimension}, received ${values.length}`
      );
    }

    return this.normalize(values);
  }

  private parseOutputDimension(configuredDimension?: string): number {
    const dimension = configuredDimension
      ? Number(configuredDimension)
      : 3072;

    if (!Number.isInteger(dimension) || dimension < 1 || dimension > 3072) {
      throw new Error(
        "EMBEDDING_DIMENSION must be an integer between 1 and 3072"
      );
    }

    return dimension;
  }

  private normalize(values: number[]): number[] {
    const magnitude = Math.sqrt(
      values.reduce((sum, value) => sum + value * value, 0)
    );

    if (!Number.isFinite(magnitude) || magnitude === 0) {
      throw new Error("Cannot normalize an invalid or zero-length embedding");
    }

    return values.map((value) => value / magnitude);
  }
}

export const embeddingService = new EmbeddingService();
