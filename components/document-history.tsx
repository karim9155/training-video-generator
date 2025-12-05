"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { FileText, Image as ImageIcon, Clock, Video, BookOpen, Sparkles, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface DocumentImage {
  id: string
  image_index: number
  filename: string
  supabase_url: string
  mime_type: string
  page_number: number | null
  is_selected: boolean
}

interface DocumentText {
  id: string
  page_number: number
  text_content: string
}

interface Document {
  id: string
  filename: string
  file_type: string
  file_size: number
  created_at: string
  images?: DocumentImage[]
  texts?: DocumentText[]
  generation_status?: string
}

interface DocumentHistoryProps {
  onSuccess?: (data: any) => void
}

export function DocumentHistory({ onSuccess }: DocumentHistoryProps) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)

  useEffect(() => {
    fetchDocuments()
    
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchDocuments, 10000);
    return () => clearInterval(interval);
  }, [])

  const fetchDocuments = async () => {
    try {
      const response = await fetch("/api/documents")
      if (response.ok) {
        const data = await response.json()
        setDocuments(data)
      }
    } catch (error) {
      console.error("Error fetching documents:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDocumentDetails = async (docId: string) => {
    try {
      const response = await fetch(`/api/documents/${docId}`)
      if (response.ok) {
        const data = await response.json()
        setSelectedDoc(data)
      }
    } catch (error) {
      console.error("Error fetching document details:", error)
    }
  }

  const handleDocumentClick = (doc: Document) => {
    fetchDocumentDetails(doc.id)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB"
    return (bytes / (1024 * 1024)).toFixed(2) + " MB"
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const handleGenerateOption = async (optionType: "interactive" | "narrative" | "ai") => {
    if (!selectedDoc) return

    setIsGenerating(true)

    try {
      const formData = new FormData()
      formData.append("documentId", selectedDoc.id)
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
      
      if (optionType === "narrative" && onSuccess) {
        // Pass the whole data object so we have documentId and the slides
        onSuccess(data)
      } else {
        alert(`${optionType} content generation started successfully!`)
      }
    } catch (error) {
      console.error("Error generating content:", error)
      alert("Failed to generate content. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedDoc) return

    try {
      const response = await fetch(`/api/documents/${selectedDoc.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete document")
      }

      // Remove from list and clear selection
      setDocuments(documents.filter(d => d.id !== selectedDoc.id))
      setSelectedDoc(null)
      alert("Document deleted successfully")
    } catch (error) {
      console.error("Error deleting document:", error)
      alert("Failed to delete document")
    }
  }

  const generationOptions = [
    {
      type: "interactive" as const,
      title: "Interactive Course",
      description: "Generate an interactive training course",
      icon: BookOpen,
      color: "from-blue-500 to-cyan-500",
    },
    {
      type: "narrative" as const,
      title: "Narrative Video",
      description: "Create a story-driven video",
      icon: Video,
      color: "from-purple-500 to-pink-500",
    },
    {
      type: "ai" as const,
      title: "AI Video",
      description: "Generate an AI-powered video",
      icon: Sparkles,
      color: "from-orange-500 to-red-500",
    },
  ]

  if (isLoading) {
    return <div className="text-center py-8">Loading documents...</div>
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Documents List */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Document History</CardTitle>
            <CardDescription>Your uploaded PDFs</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[600px] pr-4">
              <div className="space-y-2">
                {documents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No documents yet
                  </p>
                ) : (
                  documents.map((doc) => (
                    <Button
                      key={doc.id}
                      variant={selectedDoc?.id === doc.id ? "secondary" : "ghost"}
                      className="w-full justify-start h-auto py-3"
                      onClick={() => handleDocumentClick(doc)}
                    >
                      <div className="flex items-start gap-3 w-full">
                        <FileText className="h-5 w-5 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 text-left overflow-hidden">
                          <p className="font-medium truncate">{doc.filename}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(doc.created_at)}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(doc.file_size)}
                            </p>
                            {doc.generation_status === 'generating' && (
                              <Badge variant="outline" className="text-[10px] h-5 px-1 border-blue-500 text-blue-500 animate-pulse">Generating</Badge>
                            )}
                            {doc.generation_status === 'completed' && (
                              <Badge variant="outline" className="text-[10px] h-5 px-1 border-green-500 text-green-500">Ready</Badge>
                            )}
                            {doc.generation_status === 'failed' && (
                              <Badge variant="outline" className="text-[10px] h-5 px-1 border-red-500 text-red-500">Failed</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </Button>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Document Details */}
      <div className="lg:col-span-2">
        {selectedDoc ? (
          <Card>
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div className="space-y-1.5">
                <CardTitle>{selectedDoc.filename}</CardTitle>
                <CardDescription>
                  Uploaded {formatDate(selectedDoc.created_at)} • {formatFileSize(selectedDoc.file_size)}
                </CardDescription>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="icon" className="h-8 w-8">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the document
                      and all its extracted images and text from our servers.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="images" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="images">
                    <ImageIcon className="h-4 w-4 mr-2" />
                    Images ({selectedDoc.images?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="text">
                    <FileText className="h-4 w-4 mr-2" />
                    Text ({selectedDoc.texts?.length || 0} pages)
                  </TabsTrigger>
                  <TabsTrigger value="generate">
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="images" className="mt-4">
                  <ScrollArea className="h-[500px]">
                    {selectedDoc.images && selectedDoc.images.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pr-4">
                        {selectedDoc.images.map((image) => (
                          <div key={image.id} className="relative group">
                            <div className="border rounded-lg overflow-hidden bg-muted">
                              <img
                                src={image.supabase_url}
                                alt={image.filename}
                                className="w-full h-40 object-contain"
                              />
                            </div>
                            <div className="mt-2 space-y-1">
                              <p className="text-xs font-medium">Image {image.image_index + 1}</p>
                              {image.page_number && (
                                <Badge variant="outline" className="text-xs">
                                  Page {image.page_number}
                                </Badge>
                              )}
                              {image.is_selected && (
                                <Badge variant="default" className="text-xs ml-1">
                                  Selected
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        No images extracted from this document
                      </p>
                    )}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="text" className="mt-4">
                  <ScrollArea className="h-[500px]">
                    {selectedDoc.texts && selectedDoc.texts.length > 0 ? (
                      <div className="space-y-4 pr-4">
                        {selectedDoc.texts.map((text) => (
                          <Card key={text.id}>
                            <CardHeader className="pb-3">
                              <CardTitle className="text-sm">
                                <Badge variant="outline">Page {text.page_number}</Badge>
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <p className="text-sm whitespace-pre-wrap">{text.text_content}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        No text extracted from this document
                      </p>
                    )}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="generate" className="mt-4">
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Choose how you want to generate content from this document
                    </p>
                    <div className="grid gap-4 md:grid-cols-3">
                      {generationOptions.map((option) => {
                        const Icon = option.icon
                        return (
                          <Card 
                            key={option.type}
                            className="cursor-pointer transition-all hover:shadow-lg hover:scale-105"
                            onClick={() => !isGenerating && handleGenerateOption(option.type)}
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
                    {isGenerating && (
                      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-4">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                        <span>Generating content...</span>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center h-[600px]">
              <div className="text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Select a document to view details
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
