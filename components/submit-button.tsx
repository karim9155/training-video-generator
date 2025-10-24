interface SubmitButtonProps {
  isLoading?: boolean
}

export function SubmitButton({ isLoading = false }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isLoading}
      className="w-full rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isLoading ? "Generating..." : "Generate Training Video"}
    </button>
  )
}
