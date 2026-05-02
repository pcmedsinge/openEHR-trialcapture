import { Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-3">
          <FlaskConical className="size-5 text-primary" />
          <Link to="/" className="font-semibold text-sm tracking-tight">
            TrialCapture
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  )
}
