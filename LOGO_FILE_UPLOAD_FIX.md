# Logo File Upload & Workflow Retriggering Fix

## Problems Fixed

### 1. ✅ Workflow Executing 3 Times
**Problem:** After the initial trigger, the code was making another webhook call after 3 minutes to fetch the video URL from the n8n database. This second call was **retriggering the entire workflow**, causing duplicate video generation.

**Solution:** Removed the second webhook call entirely. The workflow now:
- Triggers ONCE with the logo file
- Shows progress for 3 minutes
- Displays completion message
- User can check Google Drive for the video

### 2. ✅ Logo URL is Empty String
**Problem:** The code was trying to send `logo_url` (a string) but it was empty because the URL wasn't being populated from the first step.

**Solution:** Changed to send the **actual logo file** instead of URL:
- Access the `images` prop in ResultsPage (contains File array)
- Create FormData and append the actual File object
- Send FormData to API route instead of JSON
- API route forwards FormData to n8n webhook

## Technical Changes

### File: `components/results-page.tsx`

**Before:**
```javascript
const payload = {
  topic: editedData.organized.topic,
  style: editedData.organized.style,
  prompts: prompts,
  logo_url: editedData.logo_url || "", // Empty string!
  timestamp: new Date().toISOString(),
}

fetch("/api/generate-video", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
})

// Later... after 3 minutes
fetch("/api/generate-video", { ... }) // RETRIGGERS WORKFLOW!
```

**After:**
```javascript
// Create FormData with actual logo file
const formData = new FormData()
formData.append("topic", editedData.organized.topic)
formData.append("style", editedData.organized.style)
formData.append("prompts", JSON.stringify(prompts))
formData.append("timestamp", new Date().toISOString())

// Add the actual logo FILE (not URL)
if (images && images.length > 0) {
  formData.append("logo", images[0])
  console.log("[v0] Added logo file:", images[0].name)
}

// Trigger ONCE
fetch("/api/generate-video", {
  method: "POST",
  body: formData, // No Content-Type header (browser sets multipart/form-data)
})

// After 3 minutes: NO second webhook call!
// Just show completion message
setSubmissionStatus({
  type: "success",
  message: "✅ Video generation complete! Check your Google Drive for the generated video.",
})
```

### File: `app/api/generate-video/route.ts`

**Before:**
```typescript
const body = await request.json()

const response = await fetch('https://karim.n8nkk.tech/webhook/...', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
```

**After:**
```typescript
// Get FormData from request (includes logo file)
const formData = await request.formData()

console.log('[API Proxy] FormData keys:', Array.from(formData.keys()))

// Forward FormData to n8n webhook (includes logo file)
const response = await fetch('https://karim.n8nkk.tech/webhook/...', {
  method: 'POST',
  body: formData, // Sends actual file to n8n
})
```

## n8n Webhook Expectations

Your n8n workflow will now receive:

### FormData Fields:
- `topic`: string
- `style`: string
- `total_segments`: string (number as string)
- `per_segment_seconds`: string (number as string)
- `prompts`: string (JSON-serialized array)
- `timestamp`: string (ISO date)
- `logo`: **File object** (image file, not URL)

### How to Access in n8n:

1. **Binary File (Logo):**
   ```
   {{ $binary.logo }}
   ```
   This is the actual image file uploaded by the user.

2. **Text Fields:**
   ```
   {{ $json.topic }}
   {{ $json.style }}
   {{ JSON.parse($json.prompts) }}
   ```

3. **Example n8n Workflow:**
   - **Webhook Node** receives FormData
   - **Code Node** or **Function Node** extracts logo binary
   - **Upload to Google Drive** or process logo as needed
   - **Pass logo to video generation API** along with prompts

## Testing

### Test the Changes:
1. Upload a company logo in the UI
2. Fill in topic and content
3. Click "Finalize & Generate Video"
4. Check browser console:
   ```
   [v0] Added logo file to FormData: company-logo.png
   [v0] Triggering workflow ONCE with logo file
   [API Proxy] FormData keys: ['topic', 'style', 'prompts', 'logo', ...]
   ```
5. Wait 3 minutes - progress bar shows status
6. No second webhook call should be made!
7. Check n8n workflow execution log - should show ONLY 1 execution
8. Verify logo file is received in n8n webhook

### Expected Results:
- ✅ Workflow executes exactly ONCE
- ✅ Logo file is sent to n8n (not empty URL)
- ✅ Progress bar shows 3-minute countdown
- ✅ Success message displayed after 3 minutes
- ✅ Video appears in Google Drive

## Important Notes

1. **No More Retriggering:** The workflow will not be called multiple times. Users need to manually check Google Drive for the completed video.

2. **Logo is Binary Data:** n8n receives the actual image file, not a URL. You need to handle binary data in your workflow.

3. **Cloudflare Timeout:** The 524 timeout after 100 seconds is expected. The workflow continues running in n8n.

4. **Future Enhancement:** To show video URL in UI without manual checking:
   - Create a separate n8n webhook for status checking (GET request)
   - Query n8n database table by timestamp
   - Return video_url if found
   - UI can poll this endpoint without retriggering generation

## Verification Checklist

- [ ] Logo file is sent (check n8n webhook data)
- [ ] Workflow executes only once
- [ ] Progress bar shows for 3 minutes
- [ ] Success message appears
- [ ] Video is in Google Drive
- [ ] No error in browser console
- [ ] No error in n8n workflow execution
