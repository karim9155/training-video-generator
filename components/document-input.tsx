"use client"

import type React from "react"

import { useState } from "react"
import { Upload } from "lucide-react"
import { SubmitButton } from "./submit-button"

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

  const handleFile = (selectedFile: File) => {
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
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!file) {
      setError("Please upload a document")
      return
    }

    onSubmit(true)

    try {
      const formData = new FormData()
      formData.append("type", "document")
      formData.append("file", file)

      const response = await fetch("https://karim.n8nkk.tech/webhook/7df89a1a-e709-4332-9440-be5ecdefb40b", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to submit")
      }

      const responseData = await response.json()
      onSuccess?.(responseData)
      setFile(null)
    } catch (err) {
      setError("Failed to submit. Please try again.")
      console.error(err)
    } finally {
      onSubmit(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">Upload Document</label>
        <p className="text-xs text-muted-foreground">Supported formats: PDF, Word, PowerPoint, and text files</p>
      </div>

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
          <input type="file" accept=".pdf,.doc,.docx,.txt,.pptx" onChange={handleChange} className="hidden" />
        </label>
      </div>

      {file && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="text-xs text-muted-foreground hover:text-destructive transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <SubmitButton isLoading={isSubmitting} />
    </form>
  )
}
