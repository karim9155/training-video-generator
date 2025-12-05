
"use client"

import { useEffect, useState } from "react"
import { NarrativeEditor, NarrativeSlide } from "@/components/narrative-editor"
import { Header } from "@/components/header"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NarrativeEditorPage() {
  const params = useParams()
  const router = useRouter()
  const documentId = params.id as string
  
  const [isLoading, setIsLoading] = useState(true)
  const [narrativeData, setNarrativeData] = useState<NarrativeSlide[]>([])
  const [videos, setVideos] = useState<any[]>([])
  const [documentName, setDocumentName] = useState<string>("")

  useEffect(() => {
    if (documentId) {
      fetchData()
    }
  }, [documentId])

  const fetchData = async () => {
    try {
      const response = await fetch(`/api/narrative-scripts/${documentId}`)
      if (response.ok) {
        const data = await response.json()
        setDocumentName(data.document.filename)
        setNarrativeData(data.scripts)
        setVideos(data.videos || [])
      } else {
        console.error("Failed to fetch data")
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (data: NarrativeSlide[]) => {
    try {
      const response = await fetch("/api/save-narrative", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId,
          slides: data,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save narrative scripts");
      }

      alert("Changes saved successfully!");
    } catch (error) {
      console.error("Error saving narrative:", error);
      alert("Failed to save changes. Please try again.");
    }
  }

  const handleBack = () => {
    router.push("/")
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto py-10 px-4 text-center">
          Loading editor...
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
             <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Link>
            <h1 className="text-2xl font-bold">{documentName}</h1>
          </div>
          
          {narrativeData.length > 0 ? (
            <NarrativeEditor 
              data={narrativeData} 
              documentId={documentId}
              initialVideos={videos}
              onBack={handleBack} 
              onSave={handleSave}
            />
          ) : (
            <div className="text-center py-12 border rounded-lg bg-muted/20">
              <p className="text-muted-foreground">No narrative scripts found for this document.</p>
              <p className="text-sm text-muted-foreground mt-2">This might be because the generation failed or hasn't started yet.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
