
"use client"

import { NarrativeProjectList } from "@/components/narrative-project-list"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Plus, FileText } from "lucide-react"
import Link from "next/link"

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="mx-auto max-w-[1200px] py-12 px-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">My Projects</h1>
            <p className="text-muted-foreground mt-1">Manage your video generation projects</p>
          </div>
          <div className="flex gap-3">
            <Link href="/history">
              <Button variant="outline" className="gap-2">
                <FileText className="h-4 w-4" />
                Documents
              </Button>
            </Link>
            <Link href="/new-project">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Create New Project
              </Button>
            </Link>
          </div>
        </div>

        <NarrativeProjectList showHeader={false} />
      </div>
    </div>
  )
}
