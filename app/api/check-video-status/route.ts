import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { job_id } = await request.json()
    
    if (!job_id) {
      return NextResponse.json(
        { error: 'job_id is required' },
        { status: 400 }
      )
    }
    
    console.log('[Status Check] Checking status for job:', job_id)
    
    // Call n8n status webhook
    const response = await fetch(`https://karim.n8nkk.tech/webhook/check-status/${job_id}`, {
      method: 'GET',
    })
    
    if (!response.ok) {
      console.error('[Status Check] Error from n8n:', response.status)
      return NextResponse.json(
        { 
          status: 'error',
          message: 'Failed to check status'
        },
        { status: response.status }
      )
    }
    
    const data = await response.json()
    console.log('[Status Check] Status response:', data)
    
    // Handle array response
    let result = data
    if (Array.isArray(result) && result.length > 0) {
      result = result[0]
    }
    
    return NextResponse.json(result, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('[Status Check] Error:', error)
    return NextResponse.json(
      { 
        status: 'error',
        error: 'Failed to check status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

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
