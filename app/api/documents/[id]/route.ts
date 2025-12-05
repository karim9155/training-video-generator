import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: documentId } = await params;

    // Fetch document
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError) throw docError;

    // Fetch images
    const { data: images, error: imagesError } = await supabase
      .from("document_images")
      .select("*")
      .eq("document_id", documentId)
      .order("image_index");

    if (imagesError) throw imagesError;

    // Fetch texts
    const { data: texts, error: textsError } = await supabase
      .from("document_texts")
      .select("*")
      .eq("document_id", documentId)
      .order("page_number");

    if (textsError) throw textsError;

    return NextResponse.json({
      ...document,
      images: images || [],
      texts: texts || [],
    });
  } catch (error) {
    console.error("Error fetching document details:", error);
    return NextResponse.json(
      { error: "Failed to fetch document details" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: documentId } = await params;

    // 1. Fetch document to get storage path
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("storage_path")
      .eq("id", documentId)
      .single();

    if (docError) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // 2. Fetch all images to get their storage paths
    const { data: images, error: imagesError } = await supabase
      .from("document_images")
      .select("storage_path")
      .eq("document_id", documentId);

    if (imagesError) {
      console.error("Error fetching images for deletion:", imagesError);
    }

    // 3. Delete files from Supabase Storage
    const filesToDelete = [];
    
    // Add PDF file
    if (document.storage_path) {
      filesToDelete.push(document.storage_path);
    }

    // Add image files
    if (images && images.length > 0) {
      filesToDelete.push(...images.map(img => img.storage_path));
    }

    if (filesToDelete.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("videos")
        .remove(filesToDelete);

      if (storageError) {
        console.error("Error deleting files from storage:", storageError);
        // Continue to delete DB record even if storage deletion fails partially
      }
    }

    // 4. Delete document record (Cascade will handle images and texts)
    const { error: deleteError } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting document:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
