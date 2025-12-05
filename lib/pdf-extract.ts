import { randomUUID } from "crypto";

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
 * Extract images and text from PDF buffer using remote API
 */
export async function extractImagesFromPdfBuffer(
  pdfBuffer: Buffer
): Promise<PdfExtractionResult> {
  try {
    const blob = new Blob([pdfBuffer], { type: "application/pdf" });
    const formData = new FormData();
    formData.append("file", blob, "document.pdf");

    const response = await fetch("http://54.37.78.55:8000/extract/pdf-images", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Remote extraction script failed");
    }

    console.log(`Remote extraction results: ${result.images.length} images, ${result.texts?.length || 0} text pages`);

    // Map the results
    // We assume the remote API returns base64 in the image objects
    const extractedImages: ExtractedImage[] = result.images.map((img: any) => ({
      index: img.index,
      mimeType: img.mimeType,
      base64: img.base64, 
      pageNumber: img.pageNumber,
      width: img.width,
      height: img.height
    }));

    const extractedTexts: ExtractedText[] = result.texts || [];

    return {
      images: extractedImages,
      texts: extractedTexts,
    };
  } catch (error) {
    console.error("Error in extractImagesFromPdfBuffer:", error);
    throw new Error("Failed to extract images from PDF via remote API");
  }
}


