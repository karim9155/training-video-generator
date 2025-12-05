import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { extractImagesFromPdfBuffer } from "@/lib/pdf-extract";
import { randomUUID } from "crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Use service role key to bypass RLS for uploads
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const pdfFile = formData.get("pdf") as File;

    if (!pdfFile) {
      return NextResponse.json(
        { error: "No PDF file provided" },
        { status: 400 }
      );
    }

    console.log(`Processing PDF: ${pdfFile.name}, size: ${pdfFile.size}`);

    // Convert File to Buffer
    const arrayBuffer = await pdfFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract images and text from PDF
    console.log("Starting extraction...");
    const { images: extractedImages, texts: extractedTexts } = await extractImagesFromPdfBuffer(buffer);

    console.log(`Extracted ${extractedImages.length} images and ${extractedTexts.length} text pages from PDF`);

    if (extractedImages.length === 0) {
      return NextResponse.json(
        { error: "No images found in PDF" },
        { status: 404 }
      );
    }

    // Generate unique document ID
    const documentId = randomUUID();
    console.log(`Document ID: ${documentId}`);

    // Sanitize filename for storage
    const sanitizedFilename = pdfFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const pdfStoragePath = `pdfs/${documentId}/${sanitizedFilename}`;

    // Upload the PDF file to Supabase Storage first
    console.log(`Uploading PDF to storage path: ${pdfStoragePath}`);
    const { error: uploadError } = await supabase.storage
      .from("videos")
      .upload(pdfStoragePath, buffer, {
        contentType: pdfFile.type,
        upsert: false,
      });

    let pdfPublicUrl = null;
    if (uploadError) {
      console.error("Error uploading PDF to storage:", uploadError);
      // We continue even if upload fails, but log it
    } else {
      console.log("Successfully uploaded PDF to storage");
      const { data: { publicUrl } } = supabase.storage
        .from("videos")
        .getPublicUrl(pdfStoragePath);
      pdfPublicUrl = publicUrl;
    }

    // Create document record in database
    const { data: document, error: docError } = await supabase
      .from("documents")
      .insert([{
        id: documentId,
        filename: pdfFile.name,
        file_type: pdfFile.type,
        file_size: pdfFile.size,
        storage_path: pdfStoragePath,
        supabase_url: pdfPublicUrl
      }])
      .select()
      .single();

    if (docError) {
      console.error("Error creating document:", docError);
      throw docError;
    }

    console.log(`Created document record: ${document.id}`);

    // Upload each image to Supabase
    const uploadedImages = [];
    const imageRecords = [];
    for (const image of extractedImages) {
      const imageBuffer = Buffer.from(image.base64, "base64");
      
      // Get file extension from mime type (e.g., "image/png" -> "png")
      const ext = image.mimeType.split("/")[1] || "png";
      const fileName = `image-${image.index}.${ext}`;
      const storagePath = `pdf-images/${documentId}/${fileName}`;

      const { data, error } = await supabase.storage
        .from("videos")
        .upload(storagePath, imageBuffer, {
          contentType: image.mimeType,
          upsert: false,
        });

      if (error) {
        console.error(`Failed to upload image ${image.index}:`, error);
        console.error("Error details:", error);
        continue;
      }

      // Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("videos").getPublicUrl(storagePath);

      uploadedImages.push({
        index: image.index,
        url: publicUrl,
        fileName: storagePath,
        pageNumber: image.pageNumber,
      });

      // Prepare database record
      imageRecords.push({
        document_id: document.id,
        image_index: image.index,
        filename: fileName,
        storage_path: storagePath,
        supabase_url: publicUrl,
        mime_type: image.mimeType,
        file_size: imageBuffer.length,
        page_number: image.pageNumber,
      });
    }

    // Insert all image records into database
    if (imageRecords.length > 0) {
      const { error: imagesError } = await supabase
        .from("document_images")
        .insert(imageRecords);

      if (imagesError) {
        console.error("Error creating image records:", imagesError);
      } else {
        console.log(`Created ${imageRecords.length} image records in database`);
      }
    }

    // Insert all text records into database
    if (extractedTexts.length > 0) {
      const textRecords = extractedTexts.map(text => ({
        document_id: document.id,
        page_number: text.pageNumber,
        // Remove null bytes and other problematic characters
        text_content: text.text.replace(/\u0000/g, '').trim(),
      }));

      console.log(`Attempting to save ${textRecords.length} text records to database`);

      const { error: textsError } = await supabase
        .from("document_texts")
        .insert(textRecords);

      if (textsError) {
        console.error("Error creating text records:", textsError);
        console.error("Text records data:", JSON.stringify(textRecords.slice(0, 2), null, 2));
      } else {
        console.log(`Created ${textRecords.length} text records in database`);
      }
    } else {
      console.log("No text extracted from PDF");
    }

    console.log(`Successfully uploaded ${uploadedImages.length} out of ${extractedImages.length} images`);

    return NextResponse.json({
      documentId,
      images: uploadedImages,
      totalImages: extractedImages.length,
    });
  } catch (error) {
    console.error("Error extracting PDF images:", error);
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
    return NextResponse.json(
      { 
        error: "Failed to extract images from PDF",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
