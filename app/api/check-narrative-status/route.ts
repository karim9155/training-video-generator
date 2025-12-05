import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const documentId = searchParams.get("documentId");

  if (!documentId) {
    return NextResponse.json({ error: "Document ID is required" }, { status: 400 });
  }

  try {
    const { data: doc, error } = await supabase
      .from("documents")
      .select("generation_status")
      .eq("id", documentId)
      .single();

    if (error) {
      throw error;
    }

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // If completed, fetch the videos too
    let videos = [];
    if (doc.generation_status === "completed") {
      const { data: videoData, error: videoError } = await supabase
        .from("narrative_videos")
        .select("*")
        .eq("document_id", documentId)
        .order("video_index", { ascending: true });
      
      if (!videoError && videoData) {
        videos = videoData;
      }
    }

    return NextResponse.json({ 
      status: doc.generation_status || "idle",
      videos
    });

  } catch (error: any) {
    console.error("Error checking status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check status" },
      { status: 500 }
    );
  }
}
