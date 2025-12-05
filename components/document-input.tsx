"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Upload, Video, BookOpen, Sparkles, FileText, Clock } from "lucide-react"
import { Button } from "./ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { ScrollArea } from "./ui/scroll-area"
import { Badge } from "./ui/badge"

interface DocumentInputProps {
  onSubmit: (isSubmitting: boolean) => void
  isSubmitting: boolean
  onSuccess?: (data: any) => void
  defaultType?: "interactive" | "narrative" | "ai"
}

export function DocumentInput({ onSubmit, isSubmitting, onSuccess, defaultType }: DocumentInputProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [dragActive, setDragActive] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [documentId, setDocumentId] = useState<string>("")
  const [showOptions, setShowOptions] = useState(false)
  const [totalImages, setTotalImages] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [existingDocuments, setExistingDocuments] = useState<any[]>([])
  const [isLoadingDocs, setIsLoadingDocs] = useState(false)
  const [processingDocId, setProcessingDocId] = useState<string | null>(null)

  useEffect(() => {
    const fetchDocuments = async () => {
      setIsLoadingDocs(true)
      try {
        const response = await fetch("/api/documents")
        if (response.ok) {
          const data = await response.json()
          setExistingDocuments(data)
        }
      } catch (error) {
        console.error("Error fetching documents:", error)
      } finally {
        setIsLoadingDocs(false)
      }
    }
    
    fetchDocuments()
  }, [])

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
  const handleExistingSelect = async (doc: any) => {
    if (defaultType) {
      // If defaultType is set (like in narrative flow), generate immediately
      setDocumentId(doc.id)
      setProcessingDocId(doc.id)
      onSubmit(true)
      setError("")
      
      try {
        const formData = new FormData()
        formData.append("documentId", doc.id)
        formData.append("generationType", defaultType)

        const response = await fetch("/api/generate-content", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          throw new Error("Failed to generate content")
        }

        const data = await response.json()
        if (onSuccess) {
          onSuccess(data)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred")
        onSubmit(false)
      } finally {
        setProcessingDocId(null)
      }
    } else {
      // If no default type, select the document and show options
      setDocumentId(doc.id)
      // Create a mock file object for display purposes
      const mockFile = {
        name: doc.filename,
        size: doc.file_size,
        type: doc.file_type
      } as File
      setFile(mockFile)
      setShowOptions(true)
      setSuccess("Document selected from library.")
    }
  }

  const generationOptions = [
    {
      type: "interactive" as const,
      title: "Interactive Course",
      description: "Generate an interactive training course with quizzes and exercises",
      icon: BookOpen,
    },
    {
      type: "narrative" as const,
      title: "Narrative Video",
      description: "Create a story-driven video with narration and visuals",
      icon: Video,
    },
    {
      type: "ai" as const,
      title: "AI Video",
      description: "Generate an AI-powered video with automated content",
      icon: Sparkles,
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
              dragActive ? "border-primary bg-primary/5" : "border-border"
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
              />
            </label>
          </div>
          {isExtracting && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span>Analyzing document...</span>
            </div>
          )}
          {existingDocuments.length > 0 && (
            <div className="space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-foreground">Or choose from existing files</h3>
              </div>
              <ScrollArea className="h-[200px] rounded-md border p-4">
                <div className="grid grid-cols-1 gap-3">
                  {existingDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className={`flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 cursor-pointer transition-colors group ${
                        processingDocId === doc.id ? "opacity-70 pointer-events-none" : ""
                      }`}
                      onClick={() => !isSubmitting && handleExistingSelect(doc)}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                            {doc.filename}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{(doc.file_size / 1024 / 1024).toFixed(2)} MB</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(doc.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className={processingDocId === doc.id ? "opacity-100" : "opacity-0 group-hover:opacity-100 transition-opacity"}>
                        {processingDocId === doc.id ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        ) : (
                          "Select"
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {generationOptions.map((option) => {
            const Icon = option.icon
            return (
              <Card
                key={option.type}
                className="cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-primary/50 group"
                onClick={() => !isSubmitting && handleGenerateOption(option.type)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{option.title}</CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {option.type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{option.description}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-primary/10 p-4 text-sm text-primary">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      <div className="flex flex-col gap-4">
        {file && !showOptions && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                  {totalImages > 0 && ` • ${totalImages} images`}
                  {totalPages > 0 && ` • ${totalPages} pages`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                disabled={isSubmitting}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                Remove
              </button>
            </div>
            <div className="mt-4">
              {defaultType ? (
                <Button
                  onClick={() => handleGenerateOption(defaultType)}
                  className="w-full py-6 text-lg"
                  disabled={isSubmitting}
                >
                  Generate {defaultType.charAt(0).toUpperCase() + defaultType.slice(1)} Project
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Choose a generation type to proceed.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
