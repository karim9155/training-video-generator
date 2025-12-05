
"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Clock, ArrowRight, Plus, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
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

import { Badge } from "@/components/ui/badge"

interface Document {
  id: string
  filename: string
  file_type: string
  file_size: number
  created_at: string
  updated_at: string
  generation_status?: string
}

interface NarrativeProjectListProps {
  showHeader?: boolean
}

export function NarrativeProjectList({ showHeader = true }: NarrativeProjectListProps) {
  const [projects, setProjects] = useState<Document[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetchProjects()
    
    // Poll for updates every 10 seconds to keep status fresh
    const interval = setInterval(fetchProjects, 10000);
    return () => clearInterval(interval);
  }, [])

  const fetchProjects = async () => {
    try {
      const response = await fetch("/api/narrative-projects")
      if (response.ok) {
        const data = await response.json()
        setProjects(data)
      }
    } catch (error) {
      console.error("Error fetching narrative projects:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    setIsDeleting(id)
    try {
      const response = await fetch(`/api/narrative-projects/${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setProjects(projects.filter((p) => p.id !== id))
      } else {
        console.error("Failed to delete project")
        alert("Failed to delete project. Please try again.")
      }
    } catch (error) {
      console.error("Error deleting project:", error)
      alert("An error occurred while deleting the project.")
    } finally {
      setIsDeleting(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (isLoading) {
    return <div className="text-center py-8">Loading projects...</div>
  }

  if (projects.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <p className="text-lg font-medium mb-2">No projects yet</p>
          <p className="text-muted-foreground mb-6 text-center max-w-sm">
            Create your first project to get started with AI-powered video generation.
          </p>
          <Link href="/new-project">
            <Button>Create New Project</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {showHeader && (
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold tracking-tight">Your Narrative Projects</h2>
          <Link href="/narrative-course/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <Card key={project.id} className="hover:shadow-md transition-shadow group">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                      Narrative Video
                    </Badge>
                    {project.generation_status === 'generating' && (
                      <Badge variant="outline" className="border-blue-500 text-blue-500 animate-pulse">
                        Generating...
                      </Badge>
                    )}
                    {project.generation_status === 'completed' && (
                      <Badge variant="outline" className="border-green-500 text-green-500">
                        Ready
                      </Badge>
                    )}
                    {project.generation_status === 'failed' && (
                      <Badge variant="outline" className="border-red-500 text-red-500">
                        Failed
                      </Badge>
                    )}
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the project "{project.filename}" and all associated data including generated videos.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => handleDelete(project.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {isDeleting === project.id ? "Deleting..." : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              <CardTitle className="truncate text-lg" title={project.filename}>
                {project.filename}
              </CardTitle>
              <CardDescription>
                Updated {formatDate(project.updated_at)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center mt-2">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 mr-1" />
                  {new Date(project.created_at).toLocaleDateString()}
                </div>
                <Link href={`/narrative-course/${project.id}`}>
                  <Button variant="outline" size="sm" className="gap-2 group-hover:border-primary group-hover:text-primary">
                    Open Editor
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
