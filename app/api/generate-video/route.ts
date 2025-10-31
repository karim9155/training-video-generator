import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    // Get FormData from request (includes logo file)
    const formData = await request.formData()
    
    console.log('[API Proxy] Received FormData')
    console.log('[API Proxy] FormData keys:', Array.from(formData.keys()))
    
    // Extract text fields
    const topic = formData.get('topic') as string
    const style = formData.get('style') as string
    const total_segments = parseInt(formData.get('total_segments') as string)
    const per_segment_seconds = parseInt(formData.get('per_segment_seconds') as string)
    const promptsJson = formData.get('prompts') as string
    const timestamp = formData.get('timestamp') as string
    const logoFile = formData.get('logo') as File | null
    
    // Parse prompts from JSON string to array of objects
    const prompts = JSON.parse(promptsJson)
    
    // Create JSON body with all fields
    const bodyData: any = {
      topic,
      style,
      total_segments,
      per_segment_seconds,
      prompts, // This will be an actual array
      timestamp
    }
    
    console.log('[API Proxy] Sending JSON body with logo file')
    console.log('[API Proxy] Body data:', JSON.stringify(bodyData, null, 2))
    
    // Create multipart form data with JSON and file
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substr(2)
    const parts: Buffer[] = []
    
    // Add JSON body part
    parts.push(Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="body"\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${JSON.stringify(bodyData)}\r\n`
    ))
    
    // Add logo file part if present
    if (logoFile) {
      const logoBuffer = Buffer.from(await logoFile.arrayBuffer())
      parts.push(Buffer.from(
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="logo"; filename="${logoFile.name}"\r\n` +
        `Content-Type: ${logoFile.type}\r\n\r\n`
      ))
      parts.push(logoBuffer)
      parts.push(Buffer.from('\r\n'))
      console.log('[API Proxy] Added logo file:', logoFile.name, logoFile.size, 'bytes')
    }
    
    // Add closing boundary
    parts.push(Buffer.from(`--${boundary}--\r\n`))
    
    // Combine all parts
    const body = Buffer.concat(parts)
    
    // Forward to n8n webhook
    const response = await fetch('https://karim.n8nkk.tech/webhook/76414a08-1035-41b6-92ef-25bd91f465ce', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: body,
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('[API Proxy] n8n webhook error:', errorText)
      
      // Special handling for 524 timeout - the video IS being generated
      if (response.status === 524) {
        return NextResponse.json(
          {
            status: 'timeout',
            message: '⏱️ Video generation in progress but Cloudflare timed out',
            details: 'The workflow is still running in n8n and will complete in 1-2 minutes. The video will be uploaded to Google Drive.',
            video_url_note: 'Check your Google Drive folder for the generated video',
            solution: 'To fix this timeout issue permanently, update your n8n workflow to use the async pattern (return job_id immediately). See N8N_ASYNC_WORKFLOW_SETUP.md',
            hint: 'The video IS being generated - just check Google Drive in a minute!'
          },
          { 
            status: 202, // Accepted - processing continues
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
            }
          }
        )
      }
      
      let errorJson;
      try {
        errorJson = JSON.parse(errorText)
      } catch {
        errorJson = { error: errorText }
      }
      
      return NextResponse.json(
        { 
          error: `Webhook error: ${response.status} ${response.statusText}`,
          details: errorJson,
          hint: errorJson.hint || 'Make sure the n8n workflow is ACTIVE (not in test mode)'
        },
        { status: response.status }
      )
    }
    
    // Check content type - if it's binary, we can't handle it directly
    const contentType = response.headers.get('content-type')
    console.log('[API Proxy] Response content-type:', contentType)
    
    if (contentType?.includes('video') || contentType?.includes('octet-stream')) {
      console.log('[API Proxy] Received binary video response - this should be a URL instead')
      return NextResponse.json(
        {
          error: 'Invalid response format',
          details: {
            message: 'The webhook returned a binary video file instead of a JSON response.',
            suggestion: 'Update your n8n workflow to return { "job_id": "..." } immediately'
          },
          hint: 'Your n8n "Respond to Webhook" node should return JSON with a job_id field.'
        },
        { status: 500 }
      )
    }
    
    const data = await response.json()
    console.log('[API Proxy] n8n webhook response (full):', JSON.stringify(data, null, 2))
    console.log('[API Proxy] Response keys:', Object.keys(data))
    
    // Return the response with CORS headers
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('[API Proxy] Error:', error)
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
