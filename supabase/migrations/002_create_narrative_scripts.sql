-- Create narrative_scripts table
CREATE TABLE IF NOT EXISTS narrative_scripts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL,
    slide_title TEXT,
    voice_over TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, page_number)
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_narrative_scripts_document_id ON narrative_scripts(document_id);

-- Enable Row Level Security (RLS)
ALTER TABLE narrative_scripts ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Allow public read access on narrative_scripts"
    ON narrative_scripts
    FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on narrative_scripts"
    ON narrative_scripts
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on narrative_scripts"
    ON narrative_scripts
    FOR UPDATE
    USING (true);

CREATE POLICY "Allow public delete on narrative_scripts"
    ON narrative_scripts
    FOR DELETE
    USING (true);

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_narrative_scripts_updated_at
    BEFORE UPDATE ON narrative_scripts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
