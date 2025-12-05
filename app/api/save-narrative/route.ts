import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentId, slides } = body;

    if (!documentId || !slides || !Array.isArray(slides)) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    console.log(`Saving ${slides.length} narrative scripts for document: ${documentId}`);

    // Prepare data for upsert
    const scriptsToUpsert = slides.map((slide: any) => ({
      document_id: documentId,
      page_number: slide.page_number,
      slide_title: slide.slide_title,
      voice_over: slide.voice_over,
    }));

    const { data, error } = await supabase
      .from("narrative_scripts")
      .upsert(scriptsToUpsert, { onConflict: "document_id,page_number" })
      .select();

    if (error) {
      console.error("Error saving narrative scripts:", error);
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: "Narrative scripts saved successfully",
      data,
    });
  } catch (error) {
    console.error("Error in save-narrative:", error);
    return NextResponse.json(
      { error: "Failed to save narrative scripts" },
      { status: 500 }
    );
  }
}
