import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }

    console.log(`[API] Deleting project: ${id}`);

    // 1. Delete ONLY generated video files (keep PDF and images)
    const folders = ["generated-videos"];

    for (const folder of folders) {
      const path = `${folder}/${id}`;
      console.log(`[API] Listing files in ${path}`);
      
      const { data: files, error: listError } = await supabase.storage
        .from("videos")
        .list(path);

      if (listError) {
        console.error(`[API] Error listing files in ${path}:`, listError);
        continue;
      }

      if (files && files.length > 0) {
        const filesToDelete = files.map(f => `${path}/${f.name}`);
        console.log(`[API] Deleting ${filesToDelete.length} files from ${path}`);
        
        const { error: deleteError } = await supabase.storage
          .from("videos")
          .remove(filesToDelete);

        if (deleteError) {
          console.error(`[API] Error deleting files from ${path}:`, deleteError);
        }
      }
    }

    // 2. Delete narrative script (this removes it from projects list)
    // We do NOT delete the document itself, so it stays in Document History
    console.log(`[API] Deleting narrative script for document: ${id}`);
    const { error: dbError } = await supabase
      .from("narrative_scripts")
      .delete()
      .eq("document_id", id);

    if (dbError) {
      console.error("[API] Error deleting narrative script:", dbError);
      throw dbError;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
