
"use client"

import { useState } from "react"
import { DocumentInput } from "@/components/document-input"
import { Header } from "@/components/header"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NewNarrativeProjectPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()

  const handleSuccess = (data: any) => {
    console.log("Narrative generation success:", data)
    
    // Extract documentId
    let documentId = data.documentId
    
    if (documentId) {
      // Redirect to the editor page
      router.push(`/narrative-course/${documentId}`)
    } else {
      console.error("No documentId returned from generation")
      alert("Error: Could not find document ID. Please check console.")
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Link>
          
          <h1 className="text-3xl font-bold tracking-tight mb-8">Create New Narrative Project</h1>
          
          <DocumentInput 
            onSubmit={setIsSubmitting} 
            isSubmitting={isSubmitting} 
            onSuccess={handleSuccess}
            defaultType="narrative"
          />
        </div>
      </div>
    </main>
  )
}
