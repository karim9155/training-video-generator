"use client"

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Video, Type, Sparkles, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"

export default function NewProjectPage() {
  const features = [
    {
      title: "Interactive Course",
      description: "Generate interactive training courses from your documents",
      icon: BookOpen,
      href: "/interactive-course",
    },
    {
      title: "Narrative Video",
      description: "Create story-driven narrative videos from PDFs",
      icon: Video,
      href: "/narrative-course/new",
    },
    {
      title: "AI Video",
      description: "Generate AI-powered videos with advanced effects",
      icon: Sparkles,
      href: "/ai-video",
    },
    {
      title: "Text to Video",
      description: "Convert text and images directly into video content",
      icon: Type,
      href: "/text-to-video",
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="mx-auto max-w-[1200px] py-12 px-6">
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" className="gap-2 pl-0 hover:bg-transparent hover:text-primary">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-4 text-foreground">Create New Project</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Choose the type of content you want to create
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature) => (
            <Link key={feature.title} href={feature.href} className="block group h-full">
              <Card className="h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-primary/50">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary transition-colors duration-300">
                    <feature.icon className="h-6 w-6 text-primary group-hover:text-white transition-colors duration-300" />
                  </div>
                  <CardTitle className="text-xl font-semibold">{feature.title}</CardTitle>
                  <CardDescription className="text-base">{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
