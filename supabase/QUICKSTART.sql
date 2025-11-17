-- ==========================================
-- QUICK START: Run this FIRST in Supabase
-- ==========================================
-- Go to: https://app.supabase.com/project/YOUR_PROJECT_ID/sql
-- Copy and run this entire script

-- Step 1: Fix Storage Bucket Policies
-- ==========================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow public uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public reads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public deletes" ON storage.objects;

-- Allow public uploads
CREATE POLICY "Allow public uploads"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'videos');

-- Allow public reads  
CREATE POLICY "Allow public reads"
ON storage.objects
FOR SELECT
USING (bucket_id = 'videos');

-- Allow public deletes
CREATE POLICY "Allow public deletes"
ON storage.objects
FOR DELETE
USING (bucket_id = 'videos');

-- Step 2: Create Database Tables (OPTIONAL - for tracking)
-- ==========================================
-- You can skip this if you just want storage to work

CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    supabase_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.document_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    image_index INTEGER NOT NULL,
    filename TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    supabase_url TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size BIGINT,
    page_number INTEGER,
    is_selected BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, image_index)
);

CREATE TABLE IF NOT EXISTS public.document_texts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL,
    text_content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, page_number)
);

-- Enable RLS
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_texts ENABLE ROW LEVEL SECURITY;

-- Create public access policies
CREATE POLICY "Allow public read on documents"
    ON public.documents FOR SELECT USING (true);
CREATE POLICY "Allow public insert on documents"
    ON public.documents FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on documents"
    ON public.documents FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on documents"
    ON public.documents FOR DELETE USING (true);

CREATE POLICY "Allow public read on document_images"
    ON public.document_images FOR SELECT USING (true);
CREATE POLICY "Allow public insert on document_images"
    ON public.document_images FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on document_images"
    ON public.document_images FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on document_images"
    ON public.document_images FOR DELETE USING (true);

CREATE POLICY "Allow public read on document_texts"
    ON public.document_texts FOR SELECT USING (true);
CREATE POLICY "Allow public insert on document_texts"
    ON public.document_texts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on document_texts"
    ON public.document_texts FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on document_texts"
    ON public.document_texts FOR DELETE USING (true);

-- Success message
SELECT 'Setup complete! Storage bucket and database tables are ready.' AS status;
