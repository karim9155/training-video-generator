import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: NextRequest) {
  try {
    const { documentId, targetLanguage, languageName } = await req.json();

    if (!documentId || !targetLanguage) {
      return NextResponse.json(
        { error: "Document ID and target language are required" },
        { status: 400 }
      );
    }

    console.log(`[API] Translating script for document ${documentId} to ${targetLanguage} (${languageName})`);

    // 1. Fetch current scripts
    const { data: scripts, error: scriptsError } = await supabase
      .from("narrative_scripts")
      .select("page_number, slide_title, voice_over")
      .eq("document_id", documentId)
      .order("page_number", { ascending: true });

    if (scriptsError || !scripts) {
      throw new Error("Failed to fetch scripts");
    }

    // 2. Call n8n webhook for translation
    const webhookUrl = "https://karim.n8nkk.tech/webhook/93e2c64d-a5e1-4846-89ce-1364576f7902";
    
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        scripts,
        targetLanguage,
        languageName
      }),
    });

    if (!response.ok) {
      throw new Error("Translation webhook failed");
    }

    const webhookResponse = await response.json();
    console.log("[API] Raw webhook response:", JSON.stringify(webhookResponse).substring(0, 500));
    
    // Handle the nested array structure from n8n
    // Expected format: [{ "data": [ { ...script1 }, { ...script2 } ] }]
    let translatedScripts: any[] = [];

    if (Array.isArray(webhookResponse) && webhookResponse.length > 0 && webhookResponse[0].data) {
      translatedScripts = webhookResponse[0].data;
    } else if (Array.isArray(webhookResponse) && webhookResponse.length > 0 && Array.isArray(webhookResponse[0])) {
       // Handle case where it might be [[{...}]]
       translatedScripts = webhookResponse[0];
    } else if (Array.isArray(webhookResponse)) {
      // Fallback if it returns a flat array
      translatedScripts = webhookResponse;
    } else if (webhookResponse && webhookResponse.data && Array.isArray(webhookResponse.data)) {
        // Handle { data: [...] }
        translatedScripts = webhookResponse.data;
    } else {
      console.error("[API] Unexpected webhook response format:", JSON.stringify(webhookResponse).substring(0, 200));
      throw new Error("Invalid response format from translation webhook");
    }

    console.log(`[API] Received ${translatedScripts.length} translated scripts`);

    // 3. Update scripts in Supabase
    // We'll update them one by one or upsert
    // Since we want to replace the content, we can iterate and update
    
    for (const script of translatedScripts) {
      const { error: updateError } = await supabase
        .from("narrative_scripts")
        .update({
          voice_over: script.voice_over,
          slide_title: script.slide_title // Optional: if titles are also translated
        })
        .eq("document_id", documentId)
        .eq("page_number", script.page_number);

      if (updateError) {
        console.error(`[API] Error updating script for page ${script.page_number}:`, updateError);
      }
    }

    return NextResponse.json({ success: true, scripts: translatedScripts });

  } catch (error: any) {
    console.error("Error translating script:", error);
    return NextResponse.json(
      { error: `Failed to translate script: ${error.message || error}` },
      { status: 500 }
    );
  }
}
