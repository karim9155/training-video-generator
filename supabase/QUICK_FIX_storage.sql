-- ==========================================
-- QUICK FIX: Storage Bucket Policies
-- ==========================================
-- Run this in Supabase SQL Editor to fix the storage upload issues

-- 1. Enable public uploads to the "videos" bucket
-- This creates a policy that allows anyone to upload files

-- First, check if policies exist and drop them if needed
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Allow public uploads" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public reads" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public deletes" ON storage.objects;
EXCEPTION
    WHEN undefined_object THEN NULL;
END $$;

-- Create policy to allow public uploads to "videos" bucket
CREATE POLICY "Allow public uploads"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'videos');

-- Create policy to allow public reads from "videos" bucket
CREATE POLICY "Allow public reads"
ON storage.objects
FOR SELECT
USING (bucket_id = 'videos');

-- Create policy to allow public deletes from "videos" bucket (optional, for cleanup)
CREATE POLICY "Allow public deletes"
ON storage.objects
FOR DELETE
USING (bucket_id = 'videos');

-- ==========================================
-- Alternative: Make bucket public (simpler)
-- ==========================================
-- If the above doesn't work, go to Supabase Dashboard:
-- 1. Go to Storage > videos bucket
-- 2. Click "Policies"
-- 3. Click "New Policy"
-- 4. Choose "Allow public access" template
-- 5. Apply for INSERT, SELECT, and optionally DELETE operations
