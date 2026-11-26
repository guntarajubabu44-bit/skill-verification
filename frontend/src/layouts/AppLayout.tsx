import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Menu, Moon, Settings, ShieldCheck, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { loggedOut } from '@/lib/auth'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import { apiClient } from '@/lib/apiClient'
import { useLogoutMutation } from '@/features/auth/authApi'
import { useTheme } from '@/providers/ThemeProvider'
import { UserAvatar } from '@/components/common'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import type { AppRole } from '@/lib/auth'
import { navigation } from '@/layouts/navigation'
import { NotificationBell } from '@/components/NotificationBell'

function Sidebar({ role, onNavigate }: { role: AppRole; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-surface px-4 py-5">
      <Link
        to={`/${role}/dashboard`}
        onClick={onNavigate}
        className="mb-8 flex items-center gap-2 px-2 font-semibold"
      >
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <ShieldCheck className="size-5" />
        </span>
        <span>Skill Verification</span>
      </Link>
      <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">
        Workspace
      </p>
      <nav className="flex-1 space-y-1" aria-label={`${role} navigation`}>
        {navigation[role].map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'block rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-surface-muted hover:text-foreground',
                isActive && 'bg-accent text-primary',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-5 rounded-2xl bg-surface-muted p-3">
        <p className="text-xs font-semibold">Skill progress</p>
        <p className="mt-1 text-xs leading-5 text-muted">
          Keep building evidence to grow your verified profile.
        </p>
      </div>
    </div>
  )
}

export function AppLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)
  const { resolvedTheme, toggleTheme } = useTheme()
  const [logoutRequest, { isLoading }] = useLogoutMutation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const logout = async () => {
    try {
      await logoutRequest().unwrap()
    } catch {
      /* Local logout still completes when the server is unreachable. */
    }
    dispatch(loggedOut())
    dispatch(apiClient.util.resetApiState())
    toast.success('You have been logged out.')
    navigate('/login', { replace: true })
  }

  if (!user) return null
  const name = user.name || user.email
  const roleLabel = user.role.charAt(0).toUpperCase() + user.role.slice(1)
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-surface lg:block">
        <Sidebar role={user.role} />
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-surface/90 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
                <Sidebar role={user.role} onNavigate={() => setMobileNavOpen(false)} />
              </SheetContent>
            </Sheet>
            <div>
              <p className="text-sm font-semibold">{roleLabel} workspace</p>
              <p className="hidden text-xs text-muted sm:block">
                Your verified skills, all in one place
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <Button size="icon" variant="ghost" aria-label="Toggle theme" onClick={toggleTheme}>
              {resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 pl-2">
                  <UserAvatar name={name} src={user.avatarUrl} size="sm" />
                  <span className="hidden max-w-32 truncate text-sm sm:inline">{name}</span>
                  <ChevronDown className="size-3 text-muted" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-3 py-2">
                  <p className="text-sm font-semibold">{name}</p>
                  <p className="text-xs text-muted">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/settings')}>
                  <Settings className="mr-2 size-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem disabled={isLoading} onSelect={() => void logout()}>
                  <LogOut className="mr-2 size-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
