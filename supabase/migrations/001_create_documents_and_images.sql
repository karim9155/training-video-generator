-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    supabase_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create document_images table
CREATE TABLE IF NOT EXISTS document_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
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

-- Create document_texts table
CREATE TABLE IF NOT EXISTS document_texts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL,
    text_content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, page_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_document_images_document_id ON document_images(document_id);
CREATE INDEX IF NOT EXISTS idx_document_images_selected ON document_images(document_id, is_selected);
CREATE INDEX IF NOT EXISTS idx_document_texts_document_id ON document_texts(document_id);
CREATE INDEX IF NOT EXISTS idx_document_texts_page_number ON document_texts(document_id, page_number);

-- Enable Row Level Security (RLS)
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_texts ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (adjust based on your auth requirements)
-- For now, allowing public read/write. In production, you'd want to restrict this.

-- Documents policies
CREATE POLICY "Allow public read access on documents"
    ON documents
    FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on documents"
    ON documents
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on documents"
    ON documents
    FOR UPDATE
    USING (true);

CREATE POLICY "Allow public delete on documents"
    ON documents
    FOR DELETE
    USING (true);

-- Document images policies
CREATE POLICY "Allow public read access on document_images"
    ON document_images
    FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on document_images"
    ON document_images
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on document_images"
    ON document_images
    FOR UPDATE
    USING (true);

CREATE POLICY "Allow public delete on document_images"
    ON document_images
    FOR DELETE
    USING (true);

-- Document texts policies
CREATE POLICY "Allow public read access on document_texts"
    ON document_texts
    FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on document_texts"
    ON document_texts
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on document_texts"
    ON document_texts
    FOR UPDATE
    USING (true);

CREATE POLICY "Allow public delete on document_texts"
    ON document_texts
    FOR DELETE
    USING (true);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create a view for documents with their images
CREATE OR REPLACE VIEW documents_with_images AS
SELECT 
    d.id as document_id,
    d.filename as document_filename,
    d.file_type,
    d.file_size as document_size,
    d.storage_path as document_path,
    d.supabase_url as document_url,
    d.created_at as document_created_at,
    COUNT(di.id) as total_images,
    COUNT(di.id) FILTER (WHERE di.is_selected = true) as selected_images,
    json_agg(
        json_build_object(
            'id', di.id,
            'index', di.image_index,
            'filename', di.filename,
            'url', di.supabase_url,
            'mime_type', di.mime_type,
            'is_selected', di.is_selected
        ) ORDER BY di.image_index
    ) FILTER (WHERE di.id IS NOT NULL) as images
FROM documents d
LEFT JOIN document_images di ON d.id = di.document_id
GROUP BY d.id, d.filename, d.file_type, d.file_size, d.storage_path, d.supabase_url, d.created_at
ORDER BY d.created_at DESC;
