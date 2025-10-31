# Webhook Integration Guide

## Overview
This document explains how the webhooks should work with the updated training video generator application.

## Workflow 1: Initial Processing (Logo Upload & Prompt Generation)

**Webhook URL:** `https://karim.n8nkk.tech/webhook/7df89a1a-e709-4332-9440-be5ecdefb40b`

### Request Format
- **Method:** POST
- **Content-Type:** multipart/form-data
- **Fields:**
  - `type`: "text-with-images"
  - `content`: The training text content
  - `images`: Single company logo file (image file)

### Required Response Format
```json
{
  "organized": {
    "topic": "string",
    "style": "string",
    "meta": {
      "total_segments": number,
      "per_segment_seconds": number,
      "enforced_style_suffix": "string"
    },
    "t2v": [
      {
        "index": number,
        "duration_sec": number,
        "goal": "string",
        "visuals": "string",
        "continuity_in": "string",
        "continuity_out": "string",
        "model_prompt": "string"
      }
    ],
    "tts_segments": [
      {
        "index": number,
        "text": "string"
      }
    ],
    "tts_joined": "string",
    "continuity_chain": [
      {
        "index": number,
        "in": "string",
        "out": "string"
      }
    ]
  },
  "logo_url": "https://direct-download-url-to-logo.com/logo.png"
}
```

**IMPORTANT:** The `logo_url` field must be a publicly accessible direct download URL to the uploaded logo. This URL will be sent to the video generation workflow.

---

## Workflow 2: Video Generation

**Webhook URL:** `https://karim.n8nkk.tech/webhook-test/76414a08-1035-41b6-92ef-25bd91f465ce`

### Request Format
- **Method:** POST
- **Content-Type:** application/json

```json
{
  "topic": "string",
  "style": "string",
  "total_segments": number,
  "per_segment_seconds": number,
  "prompts": [
    {
      "segment_index": number,
      "goal": "string",
      "continuity_in": "string",
      "continuity_out": "string",
      "model_prompt": "string",
      "narration": "string"
    }
  ],
  "timestamp": "ISO 8601 timestamp",
  "logo_url": "https://direct-download-url-to-logo.com/logo.png"
}
```

**IMPORTANT:** The `logo_url` field contains the direct download URL to the company logo that should be used in the video generation.

### Required Response Format
```json
{
  "video_url": "https://direct-download-url-to-video.com/generated-video.mp4"
}
```

**IMPORTANT:** The `video_url` must be a publicly accessible direct download URL to the generated 40-second video file.

---

## User Flow

1. **User uploads logo and text**
   - User provides training content text
   - User uploads 1 company logo image
   - Clicks "Generate Training Video"

2. **First webhook processes and returns prompts + logo URL**
   - Webhook receives logo file and text
   - Uploads logo to storage and returns direct download URL
   - Generates video prompts/segments
   - Returns structured response with `logo_url`

3. **User reviews and edits prompts**
   - UI displays the generated prompts
   - User can edit topic, style, segment goals, narrations, etc.

4. **User clicks "Generate Video"**
   - Sends edited prompts + logo_url to second webhook
   - Second webhook generates 40-second video using the logo URL
   - Returns video_url in response

5. **UI displays the generated video**
   - Video player appears with the 40-second generated video
   - User can play, download, or regenerate

---

## Testing the Integration

### Test Workflow 1 Response
```bash
curl -X POST https://karim.n8nkk.tech/webhook/7df89a1a-e709-4332-9440-be5ecdefb40b \
  -F "type=text-with-images" \
  -F "content=Test training content" \
  -F "images=@logo.png"
```

Expected: JSON response with `organized` object and `logo_url` field

### Test Workflow 2 Response
```bash
curl -X POST https://karim.n8nkk.tech/webhook-test/76414a08-1035-41b6-92ef-25bd91f465ce \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Test",
    "style": "Professional",
    "total_segments": 3,
    "per_segment_seconds": 13,
    "prompts": [...],
    "logo_url": "https://example.com/logo.png",
    "timestamp": "2025-10-30T10:00:00Z"
  }'
```

Expected: JSON response with `video_url` field pointing to the generated video

---

## Notes

- Both workflows must return valid JSON responses
- All URLs (logo_url and video_url) must be publicly accessible
- The video should be approximately 40 seconds long
- Video format should be MP4 for maximum browser compatibility
- Logo should be used by the generative AI during video creation
