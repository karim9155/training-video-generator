"use client"

import type React from "react"

import { useState } from "react"
import { Upload, X } from "lucide-react"
import { SubmitButton } from "./submit-button"

interface TextWithImagesInputProps {
  onSubmit: (isSubmitting: boolean) => void
  isSubmitting: boolean
  onSuccess?: (data: any) => void
  onImagesChange?: (images: File[]) => void
}

export function TextWithImagesInput({ onSubmit, isSubmitting, onSuccess, onImagesChange }: TextWithImagesInputProps) {
  const [text, setText] = useState("")
  const [images, setImages] = useState<File[]>([])
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [dragActive, setDragActive] = useState(false)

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

    const droppedFiles = Array.from(e.dataTransfer.files)
    handleFiles(droppedFiles)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files))
    }
  }

  const handleFiles = (newFiles: File[]) => {
    const validImages = newFiles.filter((file) => file.type.startsWith("image/"))

    if (validImages.length !== newFiles.length) {
      setError("Only image files are supported")
    }

    // Only take the first image
    const updatedImages = validImages.length > 0 ? [validImages[0]] : images
    setImages(updatedImages)
    onImagesChange?.(updatedImages)
  }

  const removeImage = (index: number) => {
    const updatedImages = images.filter((_, i) => i !== index)
    setImages(updatedImages)
    onImagesChange?.(updatedImages)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!text.trim()) {
      setError("Please enter training content")
      return
    }

    if (images.length !== 1) {
      setError("Please upload your company logo")
      return
    }

    onSubmit(true)

    try {
      const formData = new FormData()
      formData.append("type", "text-with-images")
      formData.append("content", text)
      images.forEach((file) => {
        formData.append("images", file)
      })

      const response = await fetch("/api/process-content", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error("API proxy error:", errorData)
        throw new Error(errorData.error || "Failed to submit")
      }

      const responseData = await response.json()
      
      // Add logo_url to the response data if it's returned from the webhook
      // The webhook should return the logo URL after uploading it to storage
      console.log("Response from webhook:", responseData)
      
      onSuccess?.(responseData)
      setText("")
      // DON'T clear images - we need them for video generation later!
      // setImages([])
      // onImagesChange?.([])
    } catch (err) {
      setError("Failed to submit. Please try again.")
      console.error(err)
    } finally {
      onSubmit(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Text Input Section */}
      <div className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="text-input" className="block text-sm font-medium text-foreground">
            Training Content
          </label>
          <p className="text-xs text-muted-foreground">
            Enter the text content you want to convert into a training video
          </p>
        </div>

        <textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your training content here..."
          className="min-h-48 w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
        />
      </div>

      {/* Company Logo Section */}
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Company Logo <span className="text-destructive">*</span>
          </label>
          <p className="text-xs text-muted-foreground">
            Upload your company logo to be used in the video generation
          </p>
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
            <p className="mt-2 text-sm font-medium text-foreground">Drag and drop your company logo here</p>
            <p className="text-xs text-muted-foreground">or click to browse</p>
            <input
              type="file"
              accept="image/*"
              onChange={handleChange}
              className="hidden"
              disabled={images.length >= 1}
            />
          </label>
        </div>

        {/* Logo Preview */}
        {images.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Uploaded logo</p>
            <div className="grid gap-3">
              {images.map((file, index) => (
                <div key={index} className="group relative overflow-hidden rounded-lg border border-border bg-card">
                  <div className="aspect-square flex items-center justify-center bg-muted p-3">
                    <div className="text-center">
                      <p className="text-xs font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-2 right-2 rounded-full bg-destructive p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <SubmitButton isLoading={isSubmitting} />
    </form>
  )
}
