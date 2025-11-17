import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Database types
export interface Document {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  supabase_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentImage {
  id: string;
  document_id: string;
  image_index: number;
  filename: string;
  storage_path: string;
  supabase_url: string;
  mime_type: string;
  file_size: number | null;
  page_number: number | null;
  is_selected: boolean;
  created_at: string;
}

export interface DocumentText {
  id: string;
  document_id: string;
  page_number: number;
  text_content: string;
  created_at: string;
}

// Create a new document record
export async function createDocument(data: {
  filename: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  supabase_url?: string;
}) {
  const { data: document, error } = await supabase
    .from("documents")
    .insert([data])
    .select()
    .single();

  if (error) throw error;
  return document as Document;
}

// Create document images
export async function createDocumentImages(
  images: Array<{
    document_id: string;
    image_index: number;
    filename: string;
    storage_path: string;
    supabase_url: string;
    mime_type: string;
    file_size?: number;
    page_number?: number;
  }>
) {
  const { data, error } = await supabase
    .from("document_images")
    .insert(images)
    .select();

  if (error) throw error;
  return data as DocumentImage[];
}

// Get document with its images
export async function getDocumentWithImages(documentId: string) {
  const { data, error } = await supabase
    .from("documents_with_images")
    .select("*")
    .eq("document_id", documentId)
    .single();

  if (error) throw error;
  return data;
}

// Update image selection status
export async function updateImageSelection(
  imageId: string,
  isSelected: boolean
) {
  const { data, error } = await supabase
    .from("document_images")
    .update({ is_selected: isSelected })
    .eq("id", imageId)
    .select()
    .single();

  if (error) throw error;
  return data as DocumentImage;
}

// Get all selected images for a document
export async function getSelectedImages(documentId: string) {
  const { data, error } = await supabase
    .from("document_images")
    .select("*")
    .eq("document_id", documentId)
    .eq("is_selected", true)
    .order("image_index");

  if (error) throw error;
  return data as DocumentImage[];
}

// Create document texts
export async function createDocumentTexts(
  texts: Array<{
    document_id: string;
    page_number: number;
    text_content: string;
  }>
) {
  const { data, error } = await supabase
    .from("document_texts")
    .insert(texts)
    .select();

  if (error) throw error;
  return data as DocumentText[];
}

// Get all texts for a document
export async function getDocumentTexts(documentId: string) {
  const { data, error } = await supabase
    .from("document_texts")
    .select("*")
    .eq("document_id", documentId)
    .order("page_number");

  if (error) throw error;
  return data as DocumentText[];
}

// Delete a document and all its images (cascade)
export async function deleteDocument(documentId: string) {
  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (error) throw error;
}

// Get recent documents
export async function getRecentDocuments(limit = 10) {
  const { data, error } = await supabase
    .from("documents_with_images")
    .select("*")
    .order("document_created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data;
}
