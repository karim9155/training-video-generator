"use client"

import type React from "react"

import { useState } from "react"
import { Upload, Video, BookOpen, Sparkles } from "lucide-react"
import { Button } from "./ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"

interface DocumentInputProps {
  onSubmit: (isSubmitting: boolean) => void
  isSubmitting: boolean
  onSuccess?: (data: any) => void
}

export function DocumentInput({ onSubmit, isSubmitting, onSuccess }: DocumentInputProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [dragActive, setDragActive] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [documentId, setDocumentId] = useState<string>("")
  const [showOptions, setShowOptions] = useState(false)
  const [totalImages, setTotalImages] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const supportedFormats = [".pdf", ".doc", ".docx", ".txt", ".pptx"]

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = async (selectedFile: File) => {
    const fileExtension = "." + selectedFile.name.split(".").pop()?.toLowerCase()

    if (!supportedFormats.includes(fileExtension)) {
      setError(`Unsupported file format. Supported formats: ${supportedFormats.join(", ")}`)
      return
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setError("File size must be less than 50MB")
      return
    }

    setError("")
    setFile(selectedFile)
    
    // Extract images and text if it's a PDF
    if (fileExtension === ".pdf") {
      setIsExtracting(true)
      try {
        const formData = new FormData()
        formData.append("pdf", selectedFile)

        const response = await fetch("/api/extract-pdf-images", {
          method: "POST",
          body: formData,
        })

        const data = await response.json()
        
        if (!response.ok) {
          console.error("API error response:", data)
          throw new Error(data.details || data.error || "Failed to analyze document")
        }

        console.log("Received data from API:", data)
        setDocumentId(data.documentId)
        setTotalImages(data.totalImages || 0)
        setTotalPages(data.totalPages || 0)
        setSuccess(`Analysis complete! Found ${data.totalImages} image(s) and ${data.totalPages || 0} pages of text.`)
        setShowOptions(true)
      } catch (err) {
        console.error("Error analyzing document:", err)
        setError("Could not analyze document. Please try again.")
      } finally {
        setIsExtracting(false)
      }
    } else {
      // For non-PDF files, show options directly
      setShowOptions(true)
      setSuccess("Document uploaded successfully. Choose how you want to generate content.")
    }
  }

  const handleGenerateOption = async (optionType: "interactive" | "narrative" | "ai") => {
    if (!file) return

    onSubmit(true)
    setError("")
    setSuccess("")

    try {
      const formData = new FormData()
      formData.append("document", file)
      if (documentId) {
        formData.append("documentId", documentId)
      }
      formData.append("generationType", optionType)

      const response = await fetch("/api/generate-content", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to generate content")
      }

      const data = await response.json()
      console.log(`${optionType} content generated:`, data)

      if (onSuccess) {
        onSuccess(data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      onSubmit(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setError("")
    setSuccess("")
    setDocumentId("")
    setShowOptions(false)
    setTotalImages(0)
    setTotalPages(0)
  }

  const generationOptions = [
    {
      type: "interactive" as const,
      title: "Interactive Course",
      description: "Generate an interactive training course with quizzes and exercises",
      icon: BookOpen,
      color: "from-blue-500 to-cyan-500",
    },
    {
      type: "narrative" as const,
      title: "Narrative Video",
      description: "Create a story-driven video with narration and visuals",
      icon: Video,
      color: "from-purple-500 to-pink-500",
    },
    {
      type: "ai" as const,
      title: "AI Video",
      description: "Generate an AI-powered video with automated content",
      icon: Sparkles,
      color: "from-orange-500 to-red-500",
    },
  ]

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">Upload Document</label>
        <p className="text-xs text-muted-foreground">Supported formats: PDF, Word, PowerPoint, and text files</p>
      </div>

      {!showOptions ? (
        <>
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`rounded-lg border-2 border-dashed transition-colors ${
              dragActive ? "border-foreground bg-muted" : "border-border"
            }`}
          >
            <label className="flex cursor-pointer flex-col items-center justify-center px-6 py-12">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium text-foreground">Drag and drop your document here</p>
              <p className="text-xs text-muted-foreground">or click to browse</p>
              <input 
                type="file" 
                accept=".pdf,.doc,.docx,.txt,.pptx" 
                onChange={handleChange} 
                className="hidden" 
                disabled={isExtracting}
              />
            </label>
          </div>

          {file && !showOptions && (
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                  disabled={isExtracting}
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {isExtracting && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
              <span>Analyzing document...</span>
            </div>
          )}
        </>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Document Ready</CardTitle>
              <CardDescription>
                {file?.name} • {(file!.size / 1024 / 1024).toFixed(2)} MB
                {totalImages > 0 && ` • ${totalImages} images`}
                {totalPages > 0 && ` • ${totalPages} pages`}
              </CardDescription>
            </CardHeader>
          </Card>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">Choose Generation Type</h3>
            <div className="grid gap-4 md:grid-cols-3">
              {generationOptions.map((option) => {
                const Icon = option.icon
                return (
                  <Card 
                    key={option.type}
                    className="cursor-pointer transition-all hover:shadow-lg hover:scale-105"
                    onClick={() => !isSubmitting && handleGenerateOption(option.type)}
                  >
                    <CardHeader>
                      <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${option.color} flex items-center justify-center mb-3`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="text-base">{option.title}</CardTitle>
                      <CardDescription className="text-xs">{option.description}</CardDescription>
                    </CardHeader>
                  </Card>
                )
              })}
            </div>
          </div>

          <Button 
            type="button" 
            variant="outline" 
            onClick={handleReset}
            className="w-full"
            disabled={isSubmitting}
          >
            Upload Different Document
          </Button>
        </>
      )}

      {error && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-500/10 p-4 text-sm text-green-600">
          {success}
        </div>
      )}
    </div>
  )
}
