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
