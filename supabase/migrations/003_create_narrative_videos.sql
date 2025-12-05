-- Create narrative_videos table
CREATE TABLE IF NOT EXISTS narrative_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    video_index INTEGER NOT NULL,
    filename TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    supabase_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, video_index)
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_narrative_videos_document_id ON narrative_videos(document_id);

-- Enable Row Level Security (RLS)
ALTER TABLE narrative_videos ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Allow public read access on narrative_videos"
    ON narrative_videos
    FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on narrative_videos"
    ON narrative_videos
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on narrative_videos"
    ON narrative_videos
    FOR UPDATE
    USING (true);

CREATE POLICY "Allow public delete on narrative_videos"
    ON narrative_videos
    FOR DELETE
    USING (true);
