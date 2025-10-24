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
    setIsSubmitting(true)
    setSubmissionStatus({ type: null, message: "" })

    try {
      const prompts = editedData.organized.t2v.map((segment) => ({
        segment_index: segment.index,
        goal: segment.goal,
        continuity_in: segment.continuity_in,
        continuity_out: segment.continuity_out,
        model_prompt: segment.model_prompt,
        narration: editedData.organized.tts_segments.find((tts) => tts.index === segment.index)?.text || "",
      }))

      // Create FormData to send both JSON and images
      const formData = new FormData()
      
      // Add JSON data as a string field
      formData.append('data', JSON.stringify({
        topic: editedData.organized.topic,
        style: editedData.organized.style,
        total_segments: editedData.organized.meta.total_segments,
        per_segment_seconds: editedData.organized.meta.per_segment_seconds,
        prompts: prompts,
        timestamp: new Date().toISOString(),
      }))

      // Add images if they exist
      if (images && images.length > 0) {
        images.forEach((image, index) => {
          formData.append('images', image, image.name)
        })
      }

      const response = await fetch("https://karim.n8nkk.tech/webhook-test/76414a08-1035-41b6-92ef-25bd91f465ce", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Webhook error: ${response.statusText}`)
      }

      const result = await response.json()
      console.log("[v0] Webhook response:", result)

      setSubmissionStatus({
        type: "success",
        message: "Video generation started! Your video is being created.",
      })

      await onFinalize(editedData)
    } catch (error) {
      console.error("[v0] Webhook submission error:", error)
      setSubmissionStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to submit prompts. Please try again.",
      })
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
          <p className="text-sm font-medium">{submissionStatus.message}</p>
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
