import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import AdmZip from "adm-zip";
import { Agent } from "undici";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper for real-time logging with timestamps
const log = (msg: string) => console.log(`[${new Date().toLocaleTimeString()}] [API] ${msg}`);

export const maxDuration = 900; // Set max duration to 15 minutes

export async function POST(req: NextRequest) {
  let documentId: string | null = null;
  try {
    const startTime = Date.now();
    const body = await req.json();
    documentId = body.documentId;
    const { language } = body;

    if (!documentId) {
      return NextResponse.json({ error: "Document ID is required" }, { status: 400 });
    }

    log(`Generating narrative video for document: ${documentId}, Language: ${language || 'Default'}`);

    // 0. Update status to generating
    await supabase
      .from("documents")
      .update({ generation_status: "generating" })
      .eq("id", documentId);

    // 1. Fetch document info to get storage path
    log("Step 1: Fetching document info...");
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      throw new Error("Document not found");
    }
    log(`Document found: ${doc.filename}`);

    // 2. Download PDF from Supabase
    log(`Step 2: Downloading PDF from storage (${doc.storage_path})...`);
    const { data: fileBlob, error: downloadError } = await supabase.storage
      .from("videos")
      .download(doc.storage_path);

    if (downloadError || !fileBlob) {
      throw new Error("Failed to download PDF file");
    }
    log(`PDF downloaded successfully. Size: ${(fileBlob.size / 1024 / 1024).toFixed(2)} MB`);

    // 3. Fetch scripts
    log("Step 3: Fetching narrative scripts...");
    const { data: scripts, error: scriptsError } = await supabase
      .from("narrative_scripts")
      .select("page_number, slide_title, voice_over")
      .eq("document_id", documentId)
      .order("page_number", { ascending: true });

    if (scriptsError || !scripts || scripts.length === 0) {
      throw new Error("No scripts found for this document");
    }
    log(`Found ${scripts.length} scripts to process.`);

    // 4. Prepare payload for external API
    log("Step 4: Preparing payload for external API...");
    const formData = new FormData();
    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    formData.append("file", new Blob([buffer], { type: "application/pdf" }), doc.filename);
    
    // Format script as expected by the API
    formData.append("script", JSON.stringify(scripts));

    // Add language if provided
    if (language) {
      formData.append("language", language);
    }

    log("Step 5: Sending request to external video generation API (This may take several minutes)...");
    const apiStartTime = Date.now();
    
    // 5. Call external API with custom timeout
    const response = await fetch("http://54.37.78.55:8000/generate-narrative", {
      method: "POST",
      body: formData,
      // @ts-ignore - dispatcher is a valid option for node fetch (undici)
      dispatcher: new Agent({
        headersTimeout: 900000, // 15 minutes
        connectTimeout: 900000, // 15 minutes
        bodyTimeout: 900000,    // 15 minutes
      }),
    });

    const apiDuration = ((Date.now() - apiStartTime) / 1000).toFixed(2);
    log(`External API response received in ${apiDuration}s. Status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[API] External API error:", errorText);
      throw new Error(`External API failed: ${response.statusText}`);
    }

    // 6. Handle ZIP response
    log("Step 6: Processing ZIP response...");
    const zipBuffer = await response.arrayBuffer();
    const zip = new AdmZip(Buffer.from(zipBuffer));
    const zipEntries = zip.getEntries();

    log(`Received ZIP with ${zipEntries.length} entries`);

    const uploadedVideos = [];

    // 7. Process and upload videos
    log("Step 7: Uploading generated videos to storage...");
    
    // First, clear existing videos for this document to avoid duplicates
    await supabase
      .from("narrative_videos")
      .delete()
      .eq("document_id", documentId);

    let videoIndex = 0;
    for (const entry of zipEntries) {
      if (!entry.isDirectory && (entry.entryName.endsWith(".mp4") || entry.entryName.endsWith(".mov"))) {
        videoIndex++;
        const fileName = `generated-video-${videoIndex}-${Date.now()}.mp4`;
        const storagePath = `generated-videos/${documentId}/${fileName}`;
        
        log(`Uploading video ${videoIndex}: ${entry.entryName} (${(entry.getData().length / 1024 / 1024).toFixed(2)} MB)`);

        const { error: uploadError } = await supabase.storage
          .from("videos")
          .upload(storagePath, entry.getData(), {
            contentType: "video/mp4",
            upsert: false
          });

        if (uploadError) {
          console.error(`[API] Failed to upload video ${videoIndex}:`, uploadError);
          continue;
        }

        const { data: { publicUrl } } = supabase.storage
          .from("videos")
          .getPublicUrl(storagePath);

        // 8. Save to database
        const { error: dbError } = await supabase
          .from("narrative_videos")
          .insert({
            document_id: documentId,
            video_index: videoIndex,
            filename: entry.entryName,
            storage_path: storagePath,
            supabase_url: publicUrl
          });

        if (dbError) {
          console.error(`[API] Failed to save video record ${videoIndex}:`, dbError);
        } else {
          log(`Successfully saved video ${videoIndex} to DB`);
          uploadedVideos.push({
            index: videoIndex,
            url: publicUrl,
            filename: entry.entryName
          });
        }
      }
    }

    // 9. Update status to completed
    await supabase
      .from("documents")
      .update({ generation_status: "completed" })
      .eq("id", documentId);

    const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
    log(`Process complete in ${totalDuration}s. Returning ${uploadedVideos.length} videos.`);

    return NextResponse.json({
      success: true,
      videos: uploadedVideos
    });

  } catch (error: any) {
    console.error("[API] Error generating video:", error);
    
    if (documentId) {
      await supabase
        .from("documents")
        .update({ generation_status: "failed" })
        .eq("id", documentId);
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
