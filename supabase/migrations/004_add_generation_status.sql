-- Add generation_status to documents table
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS generation_status TEXT DEFAULT 'idle';

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_documents_generation_status ON documents(generation_status);
