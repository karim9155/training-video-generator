import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const documentId = formData.get("documentId") as string;
    const generationType = formData.get("generationType") as string;
    const file = formData.get("document") as File | null;

    console.log(`[API] Received request. Generation Type: ${generationType}, Document ID: ${documentId || "None"}, File: ${file ? file.name : "None"}`);

    if (generationType === "narrative") {
      console.log("[API] Processing narrative generation...");
      let textContent = "";
      let docInfo = {};
      let pages: any[] = [];

      if (documentId) {
        console.log(`[API] Fetching document info for ID: ${documentId}`);
        // Fetch document info
        const { data: doc, error: docError } = await supabase
          .from("documents")
          .select("*")
          .eq("id", documentId)
          .single();
        
        if (docError) {
          console.error("[API] Error fetching document:", docError);
        } else {
          console.log("[API] Document info fetched successfully");
          docInfo = doc;
        }

        // Fetch text content
        console.log(`[API] Fetching text content for ID: ${documentId}`);
        const { data: texts, error: textError } = await supabase
          .from("document_texts")
          .select("text_content, page_number")
          .eq("document_id", documentId)
          .order("page_number", { ascending: true });

        if (textError) {
          console.error("[API] Error fetching text:", textError);
        } else if (texts) {
          console.log(`[API] Fetched ${texts.length} text pages`);
          pages = texts;
          textContent = texts.map(t => `[Page ${t.page_number}]\n${t.text_content}`).join("\n\n");
        }
      } else if (file) {
        console.log("[API] Processing uploaded file...");
        // Handle direct file upload (e.g. text file)
        if (file.type === "text/plain" || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
          textContent = await file.text();
          pages = [{ page_number: 1, text_content: textContent }];
        }
        docInfo = {
          filename: file.name,
          file_type: file.type,
          file_size: file.size
        };
      }

      // Send to n8n webhook
      const webhookUrl = "https://karim.n8nkk.tech/webhook/df798758-7998-4d2f-b80b-621611bc0799";
      console.log(`[API] Sending to webhook: ${webhookUrl}`);
      
      try {
        const webhookFormData = new FormData();
        
        // Add file if available
        let fileToSend: Blob | File | null = file;
        let filename = file?.name || "document";

        console.log("[API] Initial file check - Direct upload:", !!file);

        if (!fileToSend && documentId && (docInfo as any).storage_path) {
          console.log("[API] Attempting to download file from storage:", (docInfo as any).storage_path);
          const { data: fileBlob, error: downloadError } = await supabase.storage
            .from("videos")
            .download((docInfo as any).storage_path);
          
          if (downloadError) {
            console.error("[API] Error downloading file from storage:", downloadError);
          } else if (fileBlob) {
            console.log("[API] Successfully downloaded file from storage. Size:", fileBlob.size);
            fileToSend = fileBlob;
            filename = (docInfo as any).filename || "document.pdf";
          } else {
            console.log("[API] Download returned no data");
          }
        }

        if (fileToSend) {
          console.log(`[API] Appending file to webhook payload: ${filename}, Size: ${fileToSend.size}, Type: ${fileToSend.type}`);
          const arrayBuffer = await fileToSend.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          webhookFormData.append("file", new Blob([buffer], { type: fileToSend.type || 'application/octet-stream' }), filename);
        } else if (textContent) {
          console.warn("[API] No binary file found, creating text file from content");
          const textBuffer = Buffer.from(textContent, 'utf-8');
          const textFilename = (docInfo as any).filename ? `${(docInfo as any).filename}.txt` : "document.txt";
          webhookFormData.append("file", new Blob([textBuffer]), textFilename);
        } else {
          console.warn("[API] No binary file and no text content found to send to webhook");
        }

        webhookFormData.append("text", textContent);
        webhookFormData.append("pages", JSON.stringify(pages));
        webhookFormData.append("document", JSON.stringify(docInfo));
        webhookFormData.append("generationType", generationType);

        console.log("[API] Sending request to webhook...");
        const webhookResponse = await fetch(webhookUrl, {
          method: "POST",
          body: webhookFormData,
        });

        let webhookData = null;
        if (!webhookResponse.ok) {
          console.error("[API] Failed to send to webhook:", await webhookResponse.text());
        } else {
          console.log("[API] Successfully sent data to n8n webhook");
          const responseText = await webhookResponse.text();
          try {
            // Try to parse JSON, but handle if it's just a string or empty
            if (responseText && responseText.trim().length > 0) {
               webhookData = JSON.parse(responseText);
               
               // Normalize data to array of slides
               let slides: any[] = [];
               if (Array.isArray(webhookData)) {
                 slides = webhookData;
               } else if (webhookData && Array.isArray(webhookData.data)) {
                 slides = webhookData.data;
               } else if (webhookData && typeof webhookData === 'object') {
                  if (webhookData.data && Array.isArray(webhookData.data.data)) {
                    slides = webhookData.data.data;
                  } else if (webhookData.page_number !== undefined || webhookData.voice_over !== undefined) {
                    slides = [webhookData];
                  } else if (webhookData.data && (webhookData.data.page_number !== undefined || webhookData.data.voice_over !== undefined)) {
                    slides = [webhookData.data];
                  } else if (webhookData.data && webhookData.data.json && (webhookData.data.json.page_number !== undefined || webhookData.data.json.voice_over !== undefined)) {
                    slides = [webhookData.data.json];
                  }
               }

               if (slides.length > 0 && documentId) {
                 console.log(`[API] Saving ${slides.length} generated slides to database for document ${documentId}`);
                 
                 const scriptsToUpsert = slides.map((slide: any) => ({
                    document_id: documentId,
                    page_number: slide.page_number || 1,
                    slide_title: slide.slide_title || `Slide ${slide.page_number || 1}`,
                    voice_over: slide.voice_over || "",
                  }));

                  const { error: saveError } = await supabase
                    .from("narrative_scripts")
                    .upsert(scriptsToUpsert, { onConflict: "document_id,page_number" });
                  
                  if (saveError) {
                    console.error("[API] Error saving generated scripts:", saveError);
                  } else {
                    console.log("[API] Successfully saved generated scripts");
                  }
               }
            } else {
               console.log("[API] Webhook returned empty response");
            }
          } catch (e) {
            console.warn("[API] Webhook response was not JSON:", responseText);
            webhookData = { message: responseText };
          }
        }

        return NextResponse.json({
          success: true,
          generationType,
          documentId,
          data: webhookData,
          message: `${generationType} content generation started`,
        });
      } catch (webhookError) {
        console.error("[API] Error sending to webhook:", webhookError);
        return NextResponse.json(
          { error: "Failed to communicate with webhook" },
          { status: 500 }
        );
      }
    }

    // For other generation types
    return NextResponse.json({
      success: true,
      generationType,
      documentId,
      message: `${generationType} content generation started`,
    });
  } catch (error) {
    console.error("Error generating content:", error);
    return NextResponse.json(
      { error: "Failed to generate content" },
      { status: 500 }
    );
  }
}
