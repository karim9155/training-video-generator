
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET() {
  try {
    // Get distinct document_ids from narrative_scripts
    const { data: scriptDocs, error: scriptError } = await supabase
      .from("narrative_scripts")
      .select("document_id")
      
    if (scriptError) throw scriptError;

    // Get unique IDs
    const uniqueDocIds = [...new Set(scriptDocs.map(item => item.document_id))];

    if (uniqueDocIds.length === 0) {
      return NextResponse.json([]);
    }

    // Fetch document details for these IDs
    const { data: documents, error: docError } = await supabase
      .from("documents")
      .select("*")
      .in("id", uniqueDocIds)
      .order("updated_at", { ascending: false });

    if (docError) throw docError;

    return NextResponse.json(documents);
  } catch (error) {
    console.error("Error fetching narrative projects:", error);
    return NextResponse.json(
      { error: "Failed to fetch narrative projects" },
      { status: 500 }
    );
  }
}
