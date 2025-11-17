-- ==========================================
-- DIAGNOSTIC: Check Storage Setup
-- ==========================================
-- Run this to see what's happening with your storage

-- 1. Check if the 'videos' bucket exists
SELECT id, name, public 
FROM storage.buckets 
WHERE name = 'videos';

-- 2. Check existing policies on storage.objects
SELECT * 
FROM pg_policies 
WHERE tablename = 'objects' 
AND schemaname = 'storage';

-- 3. Check RLS status
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'storage' 
AND tablename = 'objects';

-- ==========================================
-- COMPLETE FIX: Try this if the above didn't work
-- ==========================================

-- Option 1: Make the bucket completely public (easiest)
UPDATE storage.buckets 
SET public = true 
WHERE name = 'videos';

-- Option 2: Disable RLS on storage.objects (not recommended but works)
-- ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;

-- Option 3: Create more permissive policies
DROP POLICY IF EXISTS "Public Access" ON storage.objects;

CREATE POLICY "Public Access"
ON storage.objects
FOR ALL
USING (bucket_id = 'videos')
WITH CHECK (bucket_id = 'videos');

-- Verify the policy was created
SELECT * 
FROM pg_policies 
WHERE tablename = 'objects' 
AND policyname = 'Public Access';
