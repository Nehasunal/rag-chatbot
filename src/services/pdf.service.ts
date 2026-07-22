//Convert a PDF buffer into plain text.
import { PDFParse } from "pdf-parse";

export async function extractTextFromPdf(
  pdfBuffer: Buffer
): Promise<string> {
  const pdfParser = new PDFParse({
    data: pdfBuffer,
  });

  try {
    const result = await pdfParser.getText();
    return result.text;
  } finally {
    await pdfParser.destroy();
  }
}