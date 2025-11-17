"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { InputOptions } from "@/components/input-options"
import { TextWithImagesInput } from "@/components/text-with-images-input"
import { DocumentInput } from "@/components/document-input"
import { DocumentHistory } from "@/components/document-history"
import { ResultsPage } from "@/components/results-page"

type InputType = "text-with-images" | "document" | "history" | null

interface ResultsData {
  organized: {
    topic: string
    style: string
    meta: {
      total_segments: number
      per_segment_seconds: number
      enforced_style_suffix: string
    }
    t2v: Array<{
      index: number
      duration_sec: number
      goal: string
      visuals: string
      continuity_in: string
      continuity_out: string
      model_prompt: string
    }>
    tts_segments: Array<{
      index: number
      text: string
    }>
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

export default function Home() {
  const [selectedInput, setSelectedInput] = useState<InputType>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resultsData, setResultsData] = useState<ResultsData | null>(null)
  const [uploadedImages, setUploadedImages] = useState<File[]>([])

  const handleReset = () => {
    setSelectedInput(null)
    setUploadedImages([])
  }

  const handleResultsBack = () => {
    setResultsData(null)
    setSelectedInput(null)
    setUploadedImages([])
  }

  const handleFinalize = async (editedData: ResultsData) => {
    // Send finalized data to webhook or next step
    console.log("Finalizing with edited data:", editedData)
    // You can add additional processing here
  }

  if (resultsData) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center px-4 py-16 sm:py-24">
          <div className="w-full max-w-4xl">
            <ResultsPage 
              data={resultsData} 
              onBack={handleResultsBack} 
              onFinalize={handleFinalize}
              images={uploadedImages}
            />
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="flex items-center justify-center px-4 py-16 sm:py-24">
        <div className="w-full max-w-4xl">
          {!selectedInput ? (
            <InputOptions onSelect={setSelectedInput} />
          ) : selectedInput === "history" ? (
            <div className="space-y-8">
              <button
                onClick={handleReset}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to options
              </button>
              <DocumentHistory />
            </div>
          ) : (
            <div className="space-y-8">
              <button
                onClick={handleReset}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to options
              </button>

              {selectedInput === "text-with-images" && (
                <TextWithImagesInput
                  onSubmit={setIsSubmitting}
                  isSubmitting={isSubmitting}
                  onSuccess={setResultsData}
                  onImagesChange={setUploadedImages}
                />
              )}
              {selectedInput === "document" && (
                <DocumentInput onSubmit={setIsSubmitting} isSubmitting={isSubmitting} onSuccess={setResultsData} />
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
