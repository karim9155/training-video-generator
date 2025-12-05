
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// You should replace this with your actual regeneration webhook URL
const REGENERATE_WEBHOOK_URL = "https://karim.n8nkk.tech/webhook/3cc8d49d-fee3-4103-b69c-261b711cd8a5"; 

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentId, pageNumber, currentScript, slideTitle } = body;

    if (!documentId || pageNumber === undefined) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    console.log(`[API] Regenerating script for document ${documentId}, page ${pageNumber}`);

    // 1. Fetch full document text
    const { data: texts, error: textError } = await supabase
      .from("document_texts")
      .select("text_content, page_number")
      .eq("document_id", documentId)
      .order("page_number", { ascending: true });

    if (textError) {
      console.error("[API] Error fetching document texts:", textError);
      throw textError;
    }

    const fullText = texts?.map(t => `[Page ${t.page_number}]\n${t.text_content}`).join("\n\n") || "";

    // 2. Send to n8n webhook
    const webhookPayload = {
      fullDocumentText: fullText,
      currentScript: currentScript,
      pageNumber: pageNumber,
      slideTitle: slideTitle
    };

    console.log(`[API] Sending to webhook: ${REGENERATE_WEBHOOK_URL}`);
    
    const webhookResponse = await fetch(REGENERATE_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(webhookPayload),
    });

    if (!webhookResponse.ok) {
      const errorText = await webhookResponse.text();
      console.error("[API] Webhook error:", errorText);
      throw new Error(`Webhook failed: ${webhookResponse.statusText}`);
    }

    const responseData = await webhookResponse.json();
    
    // Handle array response format: [{ "output": "..." }]
    let newScript = "";
    
    if (Array.isArray(responseData) && responseData.length > 0) {
      newScript = responseData[0].output || responseData[0].newScript || responseData[0].voice_over || "";
    } else if (typeof responseData === 'object') {
      newScript = responseData.output || responseData.newScript || responseData.voice_over || responseData.text || "";
    } else if (typeof responseData === 'string') {
      newScript = responseData;
    }

    if (!newScript) {
        console.warn("[API] Webhook returned no script:", responseData);
    }

    return NextResponse.json({
      success: true,
      newScript: newScript
    });

  } catch (error) {
    console.error("[API] Error in regenerate-script:", error);
    return NextResponse.json(
      { error: "Failed to regenerate script" },
      { status: 500 }
    );
  }
}
