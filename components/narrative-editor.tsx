"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ArrowLeft, Save, Video, RefreshCw, Check, ChevronRight, Play, Globe } from "lucide-react"
import { cn } from "@/lib/utils"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

export interface NarrativeSlide {
  page_number: number
  slide_title: string
  voice_over: string
}

const LANGUAGES = [
  { code: "fr-FR", name: "French (France)", voice: "fr-FR-Neural2-B" },
  { code: "en-US", name: "English (US)", voice: "en-US-Neural2-J" },
  { code: "es-ES", name: "Spanish (Spain)", voice: "es-ES-Neural2-A" },
  { code: "de-DE", name: "German (Germany)", voice: "de-DE-Neural2-B" },
  { code: "it-IT", name: "Italian (Italy)", voice: "it-IT-Neural2-A" },
  { code: "pt-BR", name: "Portuguese (Brazil)", voice: "pt-BR-Neural2-A" },
  { code: "ja-JP", name: "Japanese", voice: "ja-JP-Neural2-B" },
  { code: "ko-KR", name: "Korean", voice: "ko-KR-Neural2-A" },
  { code: "zh-CN", name: "Chinese (Mandarin)", voice: "cmn-CN-Wavenet-A" },
  { code: "en-GB", name: "English (UK)", voice: "en-GB-Neural2-B" },
]

interface NarrativeEditorProps {
  data: NarrativeSlide[]
  documentId?: string
  initialVideos?: any[]
  onBack: () => void
  onSave: (data: NarrativeSlide[]) => Promise<void>
}

export function NarrativeEditor({ data, documentId, initialVideos = [], onBack, onSave }: NarrativeEditorProps) {
  const [slides, setSlides] = useState<NarrativeSlide[]>(data)
  const [isSaving, setIsSaving] = useState(false)
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null)
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false)
  const [isTranslating, setIsTranslating] = useState(false)
  const [generatedVideos, setGeneratedVideos] = useState<any[]>(initialVideos)
  const [selectedLanguage, setSelectedLanguage] = useState("fr-FR")
  
  // Step state: 1 = Edit, 2 = Language, 3 = Generate, 4 = Result
  const [currentStep, setCurrentStep] = useState(1)

  // Check status on mount and poll if generating
  useEffect(() => {
    if (!documentId) return;

    let pollInterval: NodeJS.Timeout;

    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/check-narrative-status?documentId=${documentId}`);
        if (response.ok) {
          const data = await response.json();
          
          if (data.status === 'generating') {
            setIsGeneratingVideo(true);
            setCurrentStep(3);
            // Continue polling if generating
          } else {
            // Stop polling if not generating
            if (pollInterval) clearInterval(pollInterval);
            
            if (data.status === 'completed') {
              setIsGeneratingVideo(false);
              if (data.videos && data.videos.length > 0) {
                setGeneratedVideos(data.videos);
                setCurrentStep(4);
              }
            } else if (data.status === 'failed') {
              setIsGeneratingVideo(false);
              // Optional: Show error state or stay on step 3 with error
            }
          }
        }
      } catch (error) {
        console.error("Error checking status:", error);
      }
    };

    // Initial check
    checkStatus();

    // Poll every 10 seconds
    pollInterval = setInterval(checkStatus, 10000);

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [documentId]);

  useEffect(() => {
    if (initialVideos && initialVideos.length > 0) {
      setGeneratedVideos(initialVideos)
      setCurrentStep(4)
    }
  }, [initialVideos])

  const handleVoiceOverChange = (index: number, newText: string) => {
    const newSlides = [...slides]
    newSlides[index] = { ...newSlides[index], voice_over: newText }
    setSlides(newSlides)
  }

  const handleLanguageNext = async () => {
    if (selectedLanguage === "fr-FR") {
      setCurrentStep(3);
      return;
    }

    if (!documentId) {
      alert("Document ID is missing.");
      return;
    }

    setIsTranslating(true);
    const langObj = LANGUAGES.find(l => l.code === selectedLanguage);
    
    try {
      const translateResponse = await fetch("/api/translate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          targetLanguage: selectedLanguage,
          languageName: langObj?.name
        }),
      });

      if (!translateResponse.ok) {
        const errorData = await translateResponse.json();
        throw new Error(errorData.error || "Translation failed");
      }

      const translateResult = await translateResponse.json();
      if (translateResult.scripts) {
        setSlides(translateResult.scripts);
        setCurrentStep(3);
      }
    } catch (error: any) {
      console.error("Translation error:", error);
      alert(`Translation failed: ${error.message || "Unknown error"}. Please try again.`);
    } finally {
      setIsTranslating(false);
    }
  }

  const handleGenerateVideo = async () => {
    if (!documentId) {
      alert("Document ID is missing.");
      return;
    }

    setIsGeneratingVideo(true);
    try {
      // First save current scripts
      await onSave(slides);

      const response = await fetch("/api/generate-narrative-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          documentId,
          language: selectedLanguage 
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate video");
      }

      const result = await response.json();
      console.log("Generation result:", result);
      
      if (result.success) {
        if (result.videos && result.videos.length > 0) {
          setGeneratedVideos(result.videos);
          setCurrentStep(4);
          alert("Videos generated successfully!");
        } else {
          console.warn("Success reported but no videos returned");
          // Fallback: try to fetch from DB if API returns empty list but claims success
          // This handles the case where the API might have saved them but failed to return them in the array
          alert("Generation complete. Refreshing to load videos...");
          window.location.reload();
        }
      } else {
        throw new Error(result.error || "Unknown error");
      }
    } catch (error) {
      console.error("Error generating video:", error);
      alert("Failed to generate video. Please try again.");
    } finally {
      setIsGeneratingVideo(false);
    }
  }

  const handleRegenerate = async (index: number) => {
    if (!documentId) {
      alert("Document ID is missing. Cannot regenerate.");
      return;
    }

    setRegeneratingIndex(index);
    const slide = slides[index];

    try {
      const response = await fetch("/api/regenerate-script", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId,
          pageNumber: slide.page_number,
          currentScript: slide.voice_over,
          slideTitle: slide.slide_title
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to regenerate script");
      }

      const result = await response.json();
      
      if (result.newScript) {
        handleVoiceOverChange(index, result.newScript);
      } else {
        alert("No new script returned from AI.");
      }
    } catch (error) {
      console.error("Error regenerating script:", error);
      alert("Failed to regenerate script. Please try again.");
    } finally {
      setRegeneratingIndex(null);
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await onSave(slides)
    } finally {
      setIsSaving(false)
    }
  }

  const steps = [
    { number: 1, title: "Edit Scripts" },
    { number: 2, title: "Select Language" },
    { number: 3, title: "Generate Video" },
    { number: 4, title: "Download" }
  ]

  return (
    <div className="space-y-8">
      {/* Progress Bar */}
      <div className="relative">
        <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -translate-y-1/2 z-0" />
        <div 
          className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 z-0 transition-all duration-500" 
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />
        <div className="relative z-10 flex justify-between">
          {steps.map((step) => {
            const isCompleted = currentStep > step.number
            const isCurrent = currentStep === step.number
            
            return (
              <div key={step.number} className="flex flex-col items-center gap-2 bg-background px-2">
                <div 
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300",
                    isCompleted ? "bg-primary border-primary text-primary-foreground" :
                    isCurrent ? "border-primary text-primary bg-background" :
                    "border-muted text-muted-foreground bg-background"
                  )}
                >
                  {isCompleted ? <Check className="w-6 h-6" /> : step.number}
                </div>
                <span className={cn(
                  "text-sm font-medium transition-colors duration-300",
                  isCurrent ? "text-primary" : "text-muted-foreground"
                )}>
                  {step.title}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        
        <div className="flex gap-2">
          {currentStep === 1 && (
            <>
              <Button onClick={handleSave} disabled={isSaving} variant="outline" className="gap-2">
                {isSaving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Draft
              </Button>
              <Button onClick={() => setCurrentStep(2)} className="gap-2">
                Next Step
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}
          
          {currentStep === 2 && (
            <>
              <Button onClick={() => setCurrentStep(1)} variant="outline" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleLanguageNext} disabled={isTranslating} className="gap-2">
                {isTranslating ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Translating...
                  </>
                ) : (
                  <>
                    Next Step
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </>
          )}

          {currentStep === 3 && (
            <Button onClick={() => setCurrentStep(2)} variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Language
            </Button>
          )}

          {currentStep === 4 && (
             <Button onClick={() => setCurrentStep(1)} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Start Over
            </Button>
          )}
        </div>
      </div>

      {/* Step 1: Edit Scripts */}
      {currentStep === 1 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Edit Narrative Scripts</h1>
            <p className="text-muted-foreground">
              Review and edit the voice-over scripts for each slide. These scripts will be used to generate the audio for your video.
            </p>
          </div>

          <ScrollArea className="h-[calc(100vh-350px)] pr-4">
            <div className="space-y-6 pb-8">
              {slides.map((slide, index) => (
                <Card key={index}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-medium">
                        {slide.slide_title || `Slide ${index + 1}`}
                      </CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Page {slide.page_number}</Badge>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        onClick={() => handleRegenerate(index)}
                        disabled={regeneratingIndex === index || !documentId}
                        title="Regenerate with AI"
                      >
                        {regeneratingIndex === index ? (
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">
                        Voice Over Script
                      </label>
                      <Textarea
                        value={slide.voice_over}
                        onChange={(e) => handleVoiceOverChange(index, e.target.value)}
                        className="min-h-[100px] resize-y"
                        placeholder="Enter voice over text..."
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Step 2: Select Language */}
      {currentStep === 2 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Select Language</h1>
            <p className="text-muted-foreground">
              Choose the language for the voice-over. If you select a language other than French, the script will be automatically translated.
            </p>
          </div>

          <Card>
            <CardContent className="pt-6">
              <RadioGroup 
                value={selectedLanguage} 
                onValueChange={setSelectedLanguage}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {LANGUAGES.map((lang) => (
                  <div key={lang.code} className="flex items-center space-x-2 border rounded-lg p-4 hover:bg-accent cursor-pointer transition-colors">
                    <RadioGroupItem value={lang.code} id={lang.code} />
                    <Label htmlFor={lang.code} className="flex-1 cursor-pointer">
                      <div className="font-medium">{lang.name}</div>
                      <div className="text-xs text-muted-foreground mt-1">Voice: {lang.voice}</div>
                    </Label>
                    {lang.code === "fr-FR" && (
                      <Badge variant="secondary">Default</Badge>
                    )}
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 3: Generate Video */}
      {currentStep === 3 && (
        <div className="flex flex-col items-center justify-center py-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="text-center space-y-4 max-w-lg">
            <div className="h-20 w-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
              <Video className="h-10 w-10" />
            </div>
            <h2 className="text-3xl font-bold">Ready to Generate?</h2>
            <p className="text-muted-foreground text-lg">
              {selectedLanguage !== "fr-FR" 
                ? `Your script has been translated to ${LANGUAGES.find(l => l.code === selectedLanguage)?.name}. We will now generate your video.`
                : "We will generate a video for each slide using your narrative scripts."
              }
              This process may take a few minutes.
            </p>
            
            <div className="flex flex-col gap-2 items-center">
              <Badge variant="outline" className="text-sm py-1 px-3">
                <Globe className="w-3 h-3 mr-2" />
                Language: {LANGUAGES.find(l => l.code === selectedLanguage)?.name}
              </Badge>
            </div>
          </div>

          <Button 
            size="lg" 
            onClick={handleGenerateVideo} 
            disabled={isGeneratingVideo}
            className="min-w-[200px] h-12 text-lg"
          >
            {isGeneratingVideo ? (
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Generating Video...
              </div>
            ) : (
              "Start Generation"
            )}
          </Button>
        </div>
      )}

      {/* Step 4: Download/View */}
      {currentStep === 4 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Your Video is Ready!</h1>
            <p className="text-muted-foreground">
              Preview your generated video below. You can download it or go back to make changes.
            </p>
          </div>

          <div className="flex flex-col gap-12 max-w-3xl mx-auto w-full">
            {generatedVideos.length === 0 && (
              <div className="text-center p-8 border rounded-lg bg-muted/20">
                <p className="text-muted-foreground">No videos found. Please try regenerating or refreshing the page.</p>
                <Button onClick={() => window.location.reload()} variant="outline" className="mt-4">
                  Refresh Page
                </Button>
              </div>
            )}
            {generatedVideos.map((video, idx) => (
              <Card key={idx} className="overflow-hidden border-2 hover:border-primary transition-colors shadow-md">
                <CardHeader className="p-6 bg-muted/30">
                  <CardTitle className="text-xl font-medium truncate" title={video.filename}>
                    Video Part {idx + 1}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-black">
                    <video 
                      src={video.url || video.supabase_url} 
                      controls 
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-6 bg-card">
                    <a 
                      href={video.url || video.supabase_url} 
                      download 
                      className="inline-flex items-center justify-center w-full px-4 py-3 text-base font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Video className="w-5 h-5 mr-2" />
                      Download Video
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
