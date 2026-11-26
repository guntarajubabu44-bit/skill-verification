import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          404 · Not found
        </p>
        <h1 className="mt-4 text-4xl font-bold">This page took a detour.</h1>
        <p className="mt-3 text-muted">The link may be outdated or the page may have moved.</p>
        <Button asChild className="mt-6">
          <Link to="/">Back to design system</Link>
        </Button>
      </div>
    </main>
  )
}
