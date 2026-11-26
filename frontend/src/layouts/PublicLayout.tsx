import { Link, Outlet } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-surface/90">
        <nav
          className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-10"
          aria-label="Public navigation"
        >
          <Link to="/login" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" />
            </span>
            Skill Verification
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link to="/register">Create account</Link>
            </Button>
          </div>
        </nav>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <Outlet />
      </main>
      <footer className="border-t bg-surface px-5 py-5 text-center text-xs text-muted">
        Build a portfolio of skills you can prove.
      </footer>
    </div>
  )
}
