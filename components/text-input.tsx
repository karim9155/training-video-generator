"use client"

import type React from "react"

import { useState } from "react"
import { SubmitButton } from "./submit-button"

interface TextInputProps {
  onSubmit: (isSubmitting: boolean) => void
  isSubmitting: boolean
  onSuccess?: (data: any) => void
}

export function TextInput({ onSubmit, isSubmitting, onSuccess }: TextInputProps) {
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!text.trim()) {
      setError("Please enter some training content")
      return
    }

    onSubmit(true)

    try {
      const response = await fetch("https://karim.n8nkk.tech/webhook/7df89a1a-e709-4332-9440-be5ecdefb40b", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "text",
          content: text,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to submit")
      }

      const responseData = await response.json()
      onSuccess?.(responseData)
      setText("")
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
        className="min-h-64 w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <SubmitButton isLoading={isSubmitting} />
    </form>
  )
}
