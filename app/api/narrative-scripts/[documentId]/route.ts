
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    // Fetch document details
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Fetch narrative scripts
    const { data: scripts, error: scriptError } = await supabase
      .from("narrative_scripts")
      .select("*")
      .eq("document_id", documentId)
      .order("page_number", { ascending: true });

    if (scriptError) {
      throw scriptError;
    }

    // Fetch generated videos
    let { data: videos, error: videoError } = await supabase
      .from("narrative_videos")
      .select("*")
      .eq("document_id", documentId)
      .order("video_index", { ascending: true });

    // Fallback: Check storage if DB is empty (for videos generated before the DB table existed)
    if (!videos || videos.length === 0) {
      console.log(`[API] No videos in DB for ${documentId}, checking storage...`);
      const { data: files, error: storageError } = await supabase
        .storage
        .from("videos")
        .list(`generated-videos/${documentId}`);
      
      if (files && files.length > 0) {
        console.log(`[API] Found ${files.length} videos in storage`);
        // Map storage files to video objects
        videos = files
          .filter(f => f.name.endsWith('.mp4') || f.name.endsWith('.mov'))
          .map((f, index) => {
            const { data: { publicUrl } } = supabase.storage
              .from("videos")
              .getPublicUrl(`generated-videos/${documentId}/${f.name}`);
            
            return {
              id: f.id, // Use file id as temp id
              document_id: documentId,
              video_index: index + 1,
              filename: f.name,
              storage_path: `generated-videos/${documentId}/${f.name}`,
              supabase_url: publicUrl,
              created_at: f.created_at
            };
          });
          
          // Sort by filename to try to maintain order
          videos.sort((a, b) => a.filename.localeCompare(b.filename));
      }
    }

    return NextResponse.json({
      document,
      scripts: scripts || [],
      videos: videos || []
    });
  } catch (error) {
    console.error("Error fetching narrative scripts:", error);
    return NextResponse.json(
      { error: "Failed to fetch narrative scripts" },
      { status: 500 }
    );
  }
}
