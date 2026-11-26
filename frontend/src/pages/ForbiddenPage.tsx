import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'
export function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="max-w-md">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-100 text-danger dark:bg-rose-950">
          <ShieldX />
        </div>
        <h1 className="mt-5 text-3xl font-bold">Access denied</h1>
        <p className="mt-2 text-muted">You don’t have permission to view this page.</p>
        <Button asChild className="mt-6">
          <Link to="/">Go back</Link>
        </Button>
      </div>
    </main>
  )
}
