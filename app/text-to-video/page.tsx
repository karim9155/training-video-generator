
"use client"

import { useState } from "react"
import { TextWithImagesInput } from "@/components/text-with-images-input"
import { Header } from "@/components/header"
import { ResultsPage } from "@/components/results-page"

export default function TextToVideoPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resultsData, setResultsData] = useState<any | null>(null)
  const [uploadedImages, setUploadedImages] = useState<File[]>([])

  const handleResultsBack = () => {
    setResultsData(null)
    setUploadedImages([])
  }

  const handleFinalize = async (editedData: any) => {
    console.log("Finalizing with edited data:", editedData)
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
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold tracking-tight mb-8">Text to Video</h1>
          <TextWithImagesInput
            onSubmit={setIsSubmitting}
            isSubmitting={isSubmitting}
            onSuccess={setResultsData}
            onImagesChange={setUploadedImages}
          />
        </div>
      </div>
    </main>
  )
}
