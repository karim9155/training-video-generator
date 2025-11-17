"use client"

import { FileText, ImageIcon, History } from "lucide-react"

interface InputOptionsProps {
  onSelect: (type: "text-with-images" | "document" | "history") => void
}

export function InputOptions({ onSelect }: InputOptionsProps) {
  const options = [
    {
      id: "text-with-images",
      title: "Generate from Text + Images",
      description: "Provide training content and 3 reference images to guide generation",
      icon: ImageIcon,
    },
    {
      id: "document",
      title: "Generate from Document",
      description: "Upload a PDF, Word document, or other file format",
      icon: FileText,
    },
    {
      id: "history",
      title: "Document History",
      description: "View and manage previously uploaded documents",
      icon: History,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-light text-foreground">Choose your input method</h2>
        <p className="text-muted-foreground">Select how you'd like to create your training video</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((option) => {
          const Icon = option.icon
          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id as "text-with-images" | "document" | "history")}
              className="group relative overflow-hidden rounded-lg border border-border bg-card p-6 text-left transition-all hover:border-foreground hover:shadow-lg"
            >
              <div className="space-y-3">
                <Icon className="h-8 w-8 text-muted-foreground transition-colors group-hover:text-foreground" />
                <div>
                  <h3 className="font-medium text-foreground">{option.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
