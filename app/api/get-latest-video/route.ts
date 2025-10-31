import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export async function GET(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Supabase credentials not configured' },
        { status: 500 }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('[Supabase] Fetching latest video from bucket')
    console.log('[Supabase] URL:', supabaseUrl)
    console.log('[Supabase] Key prefix:', supabaseKey.substring(0, 20) + '...')

    // List files in the 'videos' bucket, sorted by created_at descending
    // Try root folder first
    let { data: files, error } = await supabase
      .storage
      .from('videos')
      .list('', {
        limit: 10,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    console.log('[Supabase] List response - error:', error)
    console.log('[Supabase] List response - data:', files)

    if (error) {
      console.error('[Supabase] Error listing files:', error)
      return NextResponse.json(
        { error: 'Failed to fetch video', details: error.message },
        { status: 500 }
      )
    }

    console.log('[Supabase] Files found:', files?.length || 0)
    if (files && files.length > 0) {
      console.log('[Supabase] File list:', files.map(f => ({ name: f.name, created: f.created_at })))
    }

    if (!files || files.length === 0) {
      console.log('[Supabase] No videos found in bucket')
      return NextResponse.json(
        { video_url: null, message: 'No videos found' },
        { status: 200 }
      )
    }

    // Find the latest video file (filter for video extensions)
    const videoFiles = files.filter(file => 
      file.name.match(/\.(mp4|mov|avi|webm|mkv)$/i)
    )

    if (videoFiles.length === 0) {
      console.log('[Supabase] No video files found (only found:', files.map(f => f.name).join(', '), ')')
      return NextResponse.json(
        { video_url: null, message: 'No video files found' },
        { status: 200 }
      )
    }

    const latestFile = videoFiles[0]
    console.log('[Supabase] Latest video:', latestFile.name)

    // Get public URL for the file
    const { data: urlData } = supabase
      .storage
      .from('videos')
      .getPublicUrl(latestFile.name)

    const videoUrl = urlData.publicUrl

    console.log('[Supabase] Video URL:', videoUrl)

    return NextResponse.json({
      video_url: videoUrl,
      filename: latestFile.name,
      created_at: latestFile.created_at,
      size: latestFile.metadata?.size || 0
    })

  } catch (error) {
    console.error('[Supabase] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch video', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
