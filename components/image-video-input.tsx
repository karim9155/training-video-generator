"use client"

import type React from "react"

import { useState } from "react"
import { Upload } from "lucide-react"
import { SubmitButton } from "./submit-button"

interface ImageVideoInputProps {
  onSubmit: (isSubmitting: boolean) => void
  isSubmitting: boolean
}

export function ImageVideoInput({ onSubmit, isSubmitting }: ImageVideoInputProps) {
  const [files, setFiles] = useState<File[]>([])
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
    const validFiles = newFiles.filter((file) => {
      const isImage = file.type.startsWith("image/")
      const isVideo = file.type.startsWith("video/")
      return isImage || isVideo
    })

    if (validFiles.length !== newFiles.length) {
      setError("Only image and video files are supported")
    }

    setFiles((prev) => [...prev, ...validFiles])
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (files.length === 0) {
      setError("Please upload at least one image or video")
      return
    }

    onSubmit(true)

    try {
      const formData = new FormData()
      formData.append("type", "image-video")
      files.forEach((file) => {
        formData.append("files", file)
      })

      const response = await fetch("https://karim.n8nkk.tech/webhook/7df89a1a-e709-4332-9440-be5ecdefb40b", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to submit")
      }

      setSuccess("Your training video generation has started! Check your email for updates.")
      setFiles([])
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
        <label className="block text-sm font-medium text-foreground">Reference Images or Video</label>
        <p className="text-xs text-muted-foreground">
          Upload images or a short video to guide the training video generation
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
          <p className="mt-2 text-sm font-medium text-foreground">Drag and drop your files here</p>
          <p className="text-xs text-muted-foreground">or click to browse</p>
          <input type="file" multiple accept="image/*,video/*" onChange={handleChange} className="hidden" />
        </label>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Uploaded files ({files.length})</p>
          <div className="space-y-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
              >
                <span className="text-sm text-foreground truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <SubmitButton isLoading={isSubmitting} />
    </form>
  )
}
