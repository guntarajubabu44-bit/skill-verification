import { ShieldCheck } from 'lucide-react'

export function SplashScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <ShieldCheck className="size-7" />
        </span>
        <div>
          <p className="font-semibold tracking-tight">Skill Verification</p>
          <p className="mt-1 text-sm text-muted">Restoring your session…</p>
        </div>
        <span className="size-5 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      </div>
    </main>
  )
}
