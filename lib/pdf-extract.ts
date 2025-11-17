import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";

const execFileAsync = promisify(execFile);

export interface ExtractedImage {
  index: number;
  mimeType: string;
  base64: string;
  width?: number;
  height?: number;
  pageNumber?: number;
}

export interface ExtractedText {
  pageNumber: number;
  text: string;
}

export interface PdfExtractionResult {
  images: ExtractedImage[];
  texts: ExtractedText[];
}

/**
 * Extract images and text from PDF buffer using Python script
 */
export async function extractImagesFromPdfBuffer(
  pdfBuffer: Buffer
): Promise<PdfExtractionResult> {
  const tempDir = path.join(process.cwd(), "temp");
  const sessionId = randomUUID();
  const pdfPath = path.join(tempDir, `${sessionId}.pdf`);
  const outputDir = path.join(tempDir, sessionId);

  try {
    // Create temp directory
    await fs.mkdir(tempDir, { recursive: true });
    await fs.mkdir(outputDir, { recursive: true });

    // Write PDF to temp file
    await fs.writeFile(pdfPath, pdfBuffer);

    // Run Python script
    const scriptPath = path.join(process.cwd(), "scripts", "extract_pdf_images.py");
    const { stdout, stderr } = await execFileAsync("python", [
      scriptPath,
      pdfPath,
      outputDir,
    ]);

    if (stderr) {
      console.error("Python script stderr:", stderr);
    }

    // Parse result
    const result = JSON.parse(stdout);

    if (!result.success) {
      throw new Error(result.error || "Python script failed");
    }

    console.log(`Python extraction results: ${result.images.length} images, ${result.texts?.length || 0} text pages`);
    if (result.texts && result.texts.length > 0) {
      console.log(`First text sample:`, result.texts[0]);
    }

    // Read extracted images and convert to base64
    const extractedImages: ExtractedImage[] = [];

    for (const img of result.images) {
      const imageBuffer = await fs.readFile(img.path);
      const base64 = imageBuffer.toString("base64");

      extractedImages.push({
        index: img.index,
        mimeType: img.mimeType,
        base64,
        pageNumber: img.pageNumber,
      });
    }

    // Extract texts
    const extractedTexts: ExtractedText[] = result.texts || [];

    // Cleanup temp files
    await fs.rm(pdfPath, { force: true });
    await fs.rm(outputDir, { recursive: true, force: true });

    return {
      images: extractedImages,
      texts: extractedTexts,
    };
  } catch (error) {
    // Cleanup on error
    try {
      await fs.rm(pdfPath, { force: true });
      await fs.rm(outputDir, { recursive: true, force: true });
    } catch {}

    console.error("Error in extractImagesFromPdfBuffer:", error);
    throw new Error("Failed to extract images from PDF");
  }
}


