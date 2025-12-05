export function Header() {
  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto max-w-[1200px] px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Logo Placeholder - In a real app, use <Image /> with the SVG logo */}
          <div className="text-2xl font-bold tracking-tight text-primary">
            myQA<span className="text-foreground">.team</span>
          </div>
        </div>
        <div className="text-right">
          <h1 className="text-lg font-semibold text-foreground">Training Video Generator</h1>
          <p className="text-xs text-muted-foreground">
            Powered by AI
          </p>
        </div>
      </div>
    </header>
  )
}
