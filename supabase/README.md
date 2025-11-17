# Supabase Database Setup

This document explains the database structure for storing documents and their extracted images.

## Tables

### 1. `documents`
Stores metadata about uploaded PDF documents.

**Columns:**
- `id` (UUID, Primary Key) - Unique document identifier
- `filename` (TEXT) - Original filename
- `file_type` (TEXT) - MIME type (e.g., "application/pdf")
- `file_size` (BIGINT) - File size in bytes
- `storage_path` (TEXT) - Path in Supabase storage bucket
- `supabase_url` (TEXT) - Public URL to access the file
- `created_at` (TIMESTAMP) - When the document was uploaded
- `updated_at` (TIMESTAMP) - Last update timestamp

### 2. `document_images`
Stores extracted images from PDF documents.

**Columns:**
- `id` (UUID, Primary Key) - Unique image identifier
- `document_id` (UUID, Foreign Key) - References documents.id
- `image_index` (INTEGER) - Image position in the PDF (0, 1, 2...)
- `filename` (TEXT) - Image filename
- `storage_path` (TEXT) - Path in Supabase storage bucket
- `supabase_url` (TEXT) - Public URL to access the image
- `mime_type` (TEXT) - Image MIME type (e.g., "image/png", "image/jpeg")
- `file_size` (BIGINT) - Image file size in bytes
- `is_selected` (BOOLEAN) - Whether user selected this image for video generation
- `created_at` (TIMESTAMP) - When the image was extracted

### 3. `documents_with_images` (VIEW)
A convenient view that joins documents with their images.

**Returns:**
- All document fields
- `total_images` - Count of extracted images
- `selected_images` - Count of selected images
- `images` - JSON array of all images with their details

## Setup Instructions

### Step 1: Run the Migration

1. Go to your Supabase project's SQL Editor:
   ```
   https://app.supabase.com/project/YOUR_PROJECT_ID/sql
   ```

2. Copy the contents of `supabase/migrations/001_create_documents_and_images.sql`

3. Paste and run the SQL in the editor

### Step 2: Configure Storage Bucket

1. Go to Storage section:
   ```
   https://app.supabase.com/project/YOUR_PROJECT_ID/storage/buckets
   ```

2. Create or verify the "videos" bucket exists

3. Make the bucket public or configure appropriate RLS policies:
   - Click on the bucket
   - Go to "Policies"
   - Add policy for public access or custom auth rules

### Step 3: Folder Structure in Storage

The app uses this structure in the "videos" bucket:

```
videos/
├── pdfs/
│   └── {document_id}/
│       └── {original_filename}.pdf
├── pdf-images/
│   └── {document_id}/
│       ├── image-0.png
│       ├── image-1.jpg
│       └── image-2.png
└── {video_filename}.mp4
```

## API Usage

### Database Helper Functions

Import from `lib/supabase-db.ts`:

```typescript
import {
  createDocument,
  createDocumentImages,
  getDocumentWithImages,
  updateImageSelection,
  getSelectedImages,
  deleteDocument,
  getRecentDocuments
} from "@/lib/supabase-db";
```

### Example: Save Document and Images

```typescript
// 1. Create document record
const document = await createDocument({
  filename: "example.pdf",
  file_type: "application/pdf",
  file_size: 1024000,
  storage_path: "pdfs/uuid/example.pdf",
  supabase_url: "https://...storage.../example.pdf"
});

// 2. Create image records
await createDocumentImages([
  {
    document_id: document.id,
    image_index: 0,
    filename: "image-0.png",
    storage_path: "pdf-images/uuid/image-0.png",
    supabase_url: "https://...storage.../image-0.png",
    mime_type: "image/png",
    file_size: 50000
  },
  // ... more images
]);
```

### Example: Get Document with Images

```typescript
const doc = await getDocumentWithImages(documentId);
console.log(doc.document_filename);
console.log(doc.total_images);
console.log(doc.images); // Array of image objects
```

### Example: Update Image Selection

```typescript
await updateImageSelection(imageId, true); // Select image
await updateImageSelection(imageId, false); // Deselect image
```

## Security Notes

⚠️ **Current Configuration**: The migration sets up PUBLIC access policies for development.

**For Production**, you should:

1. Enable authentication in your Next.js app
2. Update RLS policies to restrict access:
   ```sql
   -- Example: Only allow authenticated users
   CREATE POLICY "Authenticated users can read documents"
       ON documents FOR SELECT
       USING (auth.role() = 'authenticated');
   ```

3. Add user_id column to track document ownership:
   ```sql
   ALTER TABLE documents ADD COLUMN user_id UUID REFERENCES auth.users(id);
   ```

## Querying Examples

### Get all documents with image count
```sql
SELECT * FROM documents_with_images;
```

### Get documents with at least 5 images
```sql
SELECT * FROM documents_with_images WHERE total_images >= 5;
```

### Get all selected images for a document
```sql
SELECT * FROM document_images 
WHERE document_id = 'your-uuid-here' 
  AND is_selected = true
ORDER BY image_index;
```

## Cleanup

To remove all tables:

```sql
DROP VIEW IF EXISTS documents_with_images;
DROP TABLE IF EXISTS document_images;
DROP TABLE IF EXISTS documents;
DROP FUNCTION IF EXISTS update_updated_at_column();
```
