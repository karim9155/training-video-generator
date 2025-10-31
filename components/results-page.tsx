"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

interface Segment {
  index: number
  duration_sec: number
  goal: string
  visuals: string
  continuity_in: string
  continuity_out: string
  model_prompt: string
}

interface TTSSegment {
  index: number
  text: string
}

interface ResultsData {
  organized: {
    topic: string
    style: string
    meta: {
      total_segments: number
      per_segment_seconds: number
      enforced_style_suffix: string
    }
    t2v: Segment[]
    tts_segments: TTSSegment[]
    tts_joined: string
    continuity_chain: Array<{
      index: number
      in: string
      out: string
    }>
  }
  logo_url?: string
  video_url?: string
}

interface ResultsPageProps {
  data: ResultsData
  onBack: () => void
  onFinalize: (editedData: ResultsData) => void
  images?: File[]
}

export function ResultsPage({ data, onBack, onFinalize, images = [] }: ResultsPageProps) {
  const [editedData, setEditedData] = useState<ResultsData>(data)
  const [expandedSegments, setExpandedSegments] = useState<Set<number>>(new Set([1]))
  const [editingField, setEditingField] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [workflowTriggered, setWorkflowTriggered] = useState(false) // Prevent duplicate triggers
  const [progress, setProgress] = useState(0)
  const [progressMessage, setProgressMessage] = useState("")
  const [jobId, setJobId] = useState<string | null>(null)
  const [submissionStatus, setSubmissionStatus] = useState<{
    type: "success" | "error" | null
    message: string
  }>({ type: null, message: "" })

  const toggleSegment = (index: number) => {
    const newExpanded = new Set(expandedSegments)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedSegments(newExpanded)
  }

  // Poll for video status
  const pollForVideo = async (jobId: string) => {
    console.log("[v0] Starting to poll for job:", jobId)
    let attempts = 0
    const maxAttempts = 60 // 5 minutes (60 * 5 seconds)
    
    const checkStatus = async (): Promise<boolean> => {
      try {
        attempts++
        console.log(`[v0] Polling attempt ${attempts}/${maxAttempts}`)
        
        const response = await fetch("/api/check-video-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ job_id: jobId }),
        })
        
        if (!response.ok) {
          console.error("[v0] Status check failed:", response.status)
          return false
        }
        
        const result = await response.json()
        console.log("[v0] Status result:", result)
        
        // Update progress based on status
        if (result.status === "completed" && result.video_url) {
          console.log("[v0] Video is ready!")
          setEditedData((prev) => ({
            ...prev,
            video_url: result.video_url,
          }))
          
          setProgress(100)
          setProgressMessage("Video generated successfully!")
          
          setTimeout(() => {
            setSubmissionStatus({
              type: "success",
              message: "Video generated successfully! You can now watch and download it below.",
            })
            setProgress(0)
            setProgressMessage("")
            setIsSubmitting(false)
          }, 1000)
          
          return true // Stop polling
        } else if (result.status === "processing") {
          // Still processing, update progress
          const progressPercent = Math.min(85, 20 + (attempts * 1.5))
          setProgress(progressPercent)
          setProgressMessage(result.message || "Generating video...")
          return false // Continue polling
        } else if (result.status === "failed" || result.status === "error") {
          throw new Error(result.message || "Video generation failed")
        }
        
        return false // Continue polling
      } catch (error) {
        console.error("[v0] Polling error:", error)
        throw error
      }
    }
    
    // Poll every 5 seconds
    const pollInterval = setInterval(async () => {
      try {
        const isDone = await checkStatus()
        
        if (isDone || attempts >= maxAttempts) {
          clearInterval(pollInterval)
          
          if (attempts >= maxAttempts) {
            setSubmissionStatus({
              type: "error",
              message: "Video generation timed out. Please check your Google Drive folder - the video might be there.",
            })
            setProgress(0)
            setProgressMessage("")
            setIsSubmitting(false)
          }
        }
      } catch (error) {
        clearInterval(pollInterval)
        setSubmissionStatus({
          type: "error",
          message: error instanceof Error ? error.message : "Failed to check video status",
        })
        setProgress(0)
        setProgressMessage("")
        setIsSubmitting(false)
      }
    }, 5000) // Check every 5 seconds
    
    // Do first check immediately
    try {
      const isDone = await checkStatus()
      if (isDone) {
        clearInterval(pollInterval)
      }
    } catch (error) {
      clearInterval(pollInterval)
      throw error
    }
  }

  const updateSegmentField = (segmentIndex: number, field: string, value: string) => {
    setEditedData((prev) => ({
      ...prev,
      organized: {
        ...prev.organized,
        t2v: prev.organized.t2v.map((seg) => (seg.index === segmentIndex ? { ...seg, [field]: value } : seg)),
      },
    }))
  }

  const updateTTSText = (segmentIndex: number, value: string) => {
    setEditedData((prev) => ({
      ...prev,
      organized: {
        ...prev.organized,
        tts_segments: prev.organized.tts_segments.map((seg) =>
          seg.index === segmentIndex ? { ...seg, text: value } : seg,
        ),
        tts_joined: prev.organized.tts_segments.map((seg) => (seg.index === segmentIndex ? value : seg.text)).join(" "),
      },
    }))
  }

  const updateMetadata = (field: string, value: string) => {
    setEditedData((prev) => ({
      ...prev,
      organized: {
        ...prev.organized,
        [field]: value,
      },
    }))
  }

  const handleFinalize = async () => {
    // Prevent duplicate triggers
    if (workflowTriggered) {
      console.log("[v0] Workflow already triggered, ignoring duplicate click")
      return
    }
    
    setIsSubmitting(true)
    setWorkflowTriggered(true) // Mark as triggered
    setSubmissionStatus({ type: null, message: "" })
    setProgress(0)
    setProgressMessage("Initializing video generation...")

    try {
      const prompts = editedData.organized.t2v.map((segment) => ({
        segment_index: segment.index,
        goal: segment.goal,
        continuity_in: segment.continuity_in,
        continuity_out: segment.continuity_out,
        model_prompt: segment.model_prompt,
        narration: editedData.organized.tts_segments.find((tts) => tts.index === segment.index)?.text || "",
      }))

      // Prepare FormData with logo file and all prompt data
      const formData = new FormData()
      formData.append("topic", editedData.organized.topic)
      formData.append("style", editedData.organized.style)
      formData.append("total_segments", editedData.organized.meta.total_segments.toString())
      formData.append("per_segment_seconds", editedData.organized.meta.per_segment_seconds.toString())
      formData.append("prompts", JSON.stringify(prompts))
      formData.append("timestamp", new Date().toISOString())
      
      // Add the actual logo file (not URL)
      console.log("[v0] DEBUG - images prop:", images)
      console.log("[v0] DEBUG - images length:", images?.length)
      if (images && images.length > 0) {
        formData.append("logo", images[0])
        console.log("[v0] ✅ Added logo file to FormData:", images[0].name, "Size:", images[0].size, "Type:", images[0].type)
      } else {
        console.warn("[v0] ⚠️ No images available! Logo will NOT be sent")
      }

      console.log("[v0] Triggering workflow ONCE - FormData keys:", Array.from(formData.keys()))
      
      setProgress(10)
      setProgressMessage("Starting video generation (this takes 2-3 minutes)...")
      
      // Trigger workflow once and ONLY once
      fetch("/api/generate-video", {
        method: "POST",
        body: formData, // Send FormData with the actual file
      }).catch(err => {
        console.log("[v0] Workflow triggered, will timeout but continues running")
      })
      
      // Show progress simulation while waiting
      setProgress(15)
      setProgressMessage("Generating video segments... (0:30 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(25)
      setProgressMessage("Creating video animations... (1:00 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(40)
      setProgressMessage("Adding narration and effects... (1:30 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(55)
      setProgressMessage("Merging video segments... (2:00 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(70)
      setProgressMessage("Uploading to Google Drive... (2:30 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(85)
      setProgressMessage("Finalizing video... (3:00 / 3:00)")
      
      await new Promise(resolve => setTimeout(resolve, 30000))
      setProgress(90)
      setProgressMessage("Waiting for video generation to complete...")
      
      // Poll Supabase every 30 seconds until video is found (max 10 minutes)
      const maxAttempts = 20 // 20 attempts x 30 seconds = 10 minutes total
      let attempt = 0
      let videoFound = false
      
      console.log("[v0] Starting to poll Supabase for video...")
      
      while (attempt < maxAttempts && !videoFound) {
        attempt++
        const elapsedMinutes = Math.floor((attempt * 30) / 60)
        const elapsedSeconds = (attempt * 30) % 60
        
        setProgressMessage(`Checking for video... (${elapsedMinutes}:${elapsedSeconds.toString().padStart(2, '0')} elapsed)`)
        console.log(`[v0] Polling attempt ${attempt}/${maxAttempts}...`)
        
        try {
          const videoResponse = await fetch("/api/get-latest-video")
          
          console.log("[v0] Response status:", videoResponse.status)
          
          if (videoResponse.ok) {
            const videoData = await videoResponse.json()
            console.log("[v0] Supabase response:", JSON.stringify(videoData, null, 2))
            console.log("[v0] video_url value:", videoData.video_url)
            console.log("[v0] video_url type:", typeof videoData.video_url)
            console.log("[v0] Has video_url?", !!videoData.video_url)
            
            if (videoData.video_url) {
              console.log("[v0] ✅ Video found in Supabase:", videoData.video_url)
              
              // Update state with the video URL
              const updatedData = {
                ...editedData,
                video_url: videoData.video_url,
              }
              
              setEditedData(updatedData)
              
              setProgress(100)
              setProgressMessage("Video ready!")
              
              setTimeout(() => {
                setSubmissionStatus({
                  type: "success",
                  message: "✅ Video generated successfully! You can now watch and download it below.",
                })
                setProgress(0)
                setProgressMessage("")
                setIsSubmitting(false)
              }, 1000)
              
              // Pass the UPDATED data with video_url
              await onFinalize(updatedData)
              videoFound = true
              return
            }
          }
        } catch (error) {
          console.log("[v0] Error polling Supabase:", error)
        }
        
        // Wait 30 seconds before next attempt
        if (!videoFound && attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 30000))
        }
      }
      
      // If we exhausted all attempts
      if (!videoFound) {
        console.log("[v0] ⚠️ Video not found after maximum polling time")
        setProgress(100)
        setProgressMessage("Timeout waiting for video")
        
        setTimeout(() => {
          setSubmissionStatus({
            type: "error",
            message: "⚠️ Video generation is taking longer than expected. Please check your Supabase bucket manually.",
          })
          setProgress(0)
          setProgressMessage("")
          setIsSubmitting(false)
        }, 1000)
      }
      
      await onFinalize(editedData)
    } catch (error) {
      console.error("[v0] Webhook submission error:", error)
      
      // Reset trigger flag on error so user can try again
      setWorkflowTriggered(false)
      
      let errorMessage = "Failed to generate video. Please try again."
      
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        errorMessage = "Network error: Unable to reach the webhook. Please check:\n1. Your internet connection\n2. The webhook URL is correct\n3. The n8n workflow is active"
      } else if (error instanceof Error) {
        errorMessage = error.message
      }
      
      setSubmissionStatus({
        type: "error",
        message: errorMessage,
      })
      setProgress(0)
      setProgressMessage("")
      setIsSubmitting(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const organized = editedData.organized

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          ← Back
        </button>
        <h1 className="text-2xl font-semibold text-foreground">Review & Edit Your Video Plan</h1>
        <div className="w-20" />
      </div>

      {submissionStatus.type && (
        <div
          className={`rounded-lg p-4 ${
            submissionStatus.type === "success"
              ? "bg-green-50 border border-green-200 text-green-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          <p className="text-sm font-medium whitespace-pre-line">{submissionStatus.message}</p>
        </div>
      )}

      {/* Progress Bar Section */}
      {isSubmitting && progress > 0 && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-foreground">Generating Video</h3>
              <span className="text-sm font-medium text-muted-foreground">{progress}%</span>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500 ease-out rounded-full"
                style={{ width: `${progress}%` }}
              >
                <div className="w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
              </div>
            </div>
            
            {/* Progress Message */}
            {progressMessage && (
              <p className="text-sm text-muted-foreground animate-pulse">{progressMessage}</p>
            )}
          </div>
        </div>
      )}

      {/* Generated Video Section */}
      {editedData.video_url && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Generated Video (40 seconds)</h2>
          <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
            <video
              controls
              className="w-full h-full"
              src={editedData.video_url}
              controlsList="nodownload"
            >
              Your browser does not support the video tag.
            </video>
          </div>
          <div className="flex gap-4">
            <a
              href={editedData.video_url}
              download
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium text-sm"
            >
              Download Video
            </a>
          </div>
        </div>
      )}

      {/* Metadata Section */}
      <div className="rounded-lg border border-border bg-card p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Video Metadata</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Topic */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Topic</label>
              <input
                type="text"
                value={organized.topic}
                onChange={(e) => updateMetadata("topic", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
              />
            </div>

            {/* Style */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Style</label>
              <input
                type="text"
                value={organized.style}
                onChange={(e) => updateMetadata("style", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
              />
            </div>

            {/* Total Segments */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Total Segments</label>
              <input
                type="number"
                value={organized.meta.total_segments}
                disabled
                className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-muted-foreground cursor-not-allowed"
              />
            </div>

            {/* Duration Per Segment */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Seconds Per Segment</label>
              <input
                type="number"
                value={organized.meta.per_segment_seconds}
                disabled
                className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Style Suffix */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Style Suffix</label>
          <textarea
            value={organized.meta.enforced_style_suffix}
            disabled
            className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-muted-foreground cursor-not-allowed min-h-20 resize-none"
          />
          <p className="text-xs text-muted-foreground">This ensures consistent visual style across all segments</p>
        </div>
      </div>

      {/* Segments Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Video Segments</h2>
        {organized.t2v.map((segment) => (
          <div key={segment.index} className="rounded-lg border border-border overflow-hidden">
            {/* Segment Header */}
            <button
              onClick={() => toggleSegment(segment.index)}
              className="w-full flex items-center justify-between bg-card hover:bg-secondary p-4 transition-colors"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                  {segment.index}
                </div>
                <div>
                  <p className="font-medium text-foreground">{segment.goal}</p>
                  <p className="text-sm text-muted-foreground">{segment.duration_sec}s</p>
                </div>
              </div>
              {expandedSegments.has(segment.index) ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              )}
            </button>

            {/* Segment Content */}
            {expandedSegments.has(segment.index) && (
              <div className="bg-background border-t border-border p-6 space-y-6">
                {/* Goal */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Goal</label>
                  <input
                    type="text"
                    value={segment.goal}
                    onChange={(e) => updateSegmentField(segment.index, "goal", e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  />
                </div>

                {/* Visuals */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Visuals Description</label>
                  <textarea
                    value={segment.visuals}
                    onChange={(e) => updateSegmentField(segment.index, "visuals", e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground min-h-24 resize-none"
                  />
                </div>

                {/* Continuity */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Continuity In</label>
                    <textarea
                      value={segment.continuity_in}
                      onChange={(e) => updateSegmentField(segment.index, "continuity_in", e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground min-h-20 resize-none text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Continuity Out</label>
                    <textarea
                      value={segment.continuity_out}
                      onChange={(e) => updateSegmentField(segment.index, "continuity_out", e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground min-h-20 resize-none text-sm"
                    />
                  </div>
                </div>

                {/* Model Prompt */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Model Prompt</label>
                  <textarea
                    value={segment.model_prompt}
                    onChange={(e) => updateSegmentField(segment.index, "model_prompt", e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground min-h-24 resize-none font-mono text-sm"
                  />
                </div>

                {/* TTS Text */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Narration Text</label>
                  <textarea
                    value={organized.tts_segments[segment.index - 1]?.text || ""}
                    onChange={(e) => updateTTSText(segment.index, e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground min-h-20 resize-none"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 justify-end pt-4">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className="px-6 py-2 rounded-lg border border-border text-foreground hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleFinalize}
          disabled={isSubmitting}
          className="px-6 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {isSubmitting ? "Generating..." : "Generate Video"}
        </button>
      </div>
    </div>
  )
}
