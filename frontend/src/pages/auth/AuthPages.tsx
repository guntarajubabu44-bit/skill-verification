import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BriefcaseBusiness, CheckCircle2, GraduationCap, Mail, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { sessionEstablished } from '@/lib/auth'
import { useAppDispatch } from '@/lib/hooks'
import { apiClient } from '@/lib/apiClient'
import {
  useForgotPasswordMutation,
  useLoginMutation,
  useRegisterMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
} from '@/features/auth/authApi'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

function messageFromError(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: string } }).data
    if (data?.message) return data.message
  }
  return 'We could not complete that request. Check your connection and try again.'
}

function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Card className="w-full max-w-md overflow-hidden shadow-xl shadow-slate-900/5">
      <div className="h-1.5 bg-gradient-to-r from-primary via-violet-400 to-sky-300" />
      <CardHeader className="px-7 pt-7">
        <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-accent text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-7 pb-7">
        {children}
        {footer && (
          <div className="mt-6 border-t pt-5 text-center text-sm text-muted">{footer}</div>
        )}
      </CardContent>
    </Card>
  )
}

function AuthError({ error }: { error: unknown }) {
  return error ? (
    <p
      role="alert"
      className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-danger dark:bg-rose-950/40"
    >
      {messageFromError(error)}
    </p>
  ) : null
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [login, result] = useLoginMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { returnTo?: string } | null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const session = await login({ email, password }).unwrap()
      dispatch(sessionEstablished(session))
      dispatch(apiClient.util.resetApiState())
      toast.success(`Welcome back, ${session.user.name.split(' ')[0]}.`)
      const returnTo = state?.returnTo
      navigate(
        returnTo?.startsWith('/') && !returnTo.startsWith('//')
          ? returnTo
          : `/${session.user.role}/dashboard`,
        { replace: true },
      )
    } catch {
      /* The mutation error is rendered inline. */
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Log in to continue building skills you can prove."
      footer={
        <>
          New to Skill Verification?{' '}
          <Link className="font-semibold text-primary hover:underline" to="/register">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link
              className="text-xs font-medium text-primary hover:underline"
              to="/forgot-password"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
          />
        </div>
        <AuthError error={result.error} />
        <Button className="w-full" size="lg" disabled={result.isLoading}>
          {result.isLoading ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthCard>
  )
}

export function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'learner' | 'employer'>('learner')
  const [register, result] = useRegisterMutation()
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const response = await register({ name, email, password, role }).unwrap()
      toast.success('Account created. Verify your email to continue.')
      navigate(
        response.verificationToken
          ? `/verify-email?token=${encodeURIComponent(response.verificationToken)}`
          : '/verify-email',
        { state: { email } },
      )
    } catch {
      /* The mutation error is rendered inline. */
    }
  }

  return (
    <AuthCard
      title="Create your account"
      description="Choose how you want to use Skill Verification."
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-semibold text-primary hover:underline" to="/login">
            Log in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <div
          className="grid grid-cols-2 gap-3"
          role="radiogroup"
          aria-label="Choose your account type"
        >
          {(
            [
              {
                value: 'learner',
                title: 'Learner',
                description: 'Prove your skills',
                Icon: GraduationCap,
              },
              {
                value: 'employer',
                title: 'Employer',
                description: 'Find verified talent',
                Icon: BriefcaseBusiness,
              },
            ] as const
          ).map(({ value, title, description, Icon }) => (
            <button
              type="button"
              role="radio"
              aria-checked={role === value}
              key={value}
              onClick={() => setRole(value)}
              className={cn(
                'rounded-2xl border p-4 text-left transition hover:border-primary/50',
                role === value
                  ? 'border-primary bg-accent/70 ring-1 ring-primary/30'
                  : 'bg-surface',
              )}
            >
              <Icon className={cn('mb-3 size-5', role === value ? 'text-primary' : 'text-muted')} />
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-1 block text-xs text-muted">{description}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-name">Full name</Label>
          <Input
            id="register-name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Avery Morgan"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-email">Email address</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Password</Label>
          <Input
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={100}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
          />
        </div>
        <AuthError error={result.error} />
        <Button className="w-full" size="lg" disabled={result.isLoading}>
          {result.isLoading ? 'Creating account…' : `Create ${role} account`}
        </Button>
      </form>
    </AuthCard>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [requestReset, result] = useForgotPasswordMutation()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await requestReset({ email }).unwrap()
      setSent(true)
    } catch {
      /* The mutation error is rendered inline. */
    }
  }
  return (
    <AuthCard
      title="Reset your password"
      description="We’ll send a password reset link if an account matches your email."
      footer={
        <Link className="font-semibold text-primary hover:underline" to="/login">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="rounded-2xl bg-emerald-50 p-5 text-sm leading-6 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          <Mail className="mb-3 size-5" />
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-1">
            If that address is registered, reset instructions are on their way.
          </p>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="forgot-email">Email address</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <AuthError error={result.error} />
          <Button className="w-full" disabled={result.isLoading}>
            {result.isLoading ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [reset, result] = useResetPasswordMutation()
  const [complete, setComplete] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await reset({ token, password }).unwrap()
      setComplete(true)
      toast.success('Password updated. Log in with your new password.')
    } catch {
      /* The mutation error is rendered inline. */
    }
  }
  return (
    <AuthCard
      title="Choose a new password"
      description="Create a new password for your account."
      footer={
        <Link className="font-semibold text-primary hover:underline" to="/login">
          Back to log in
        </Link>
      }
    >
      {complete ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" />
          <p className="text-sm text-muted">Your password is updated. You can now log in.</p>
          <Button asChild className="w-full">
            <Link to="/login">Go to log in</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <AuthError error={result.error} />
          <Button className="w-full" disabled={!token || result.isLoading}>
            {result.isLoading ? 'Updating…' : 'Update password'}
          </Button>
          {!token && (
            <p role="alert" className="text-xs text-danger">
              This reset link is missing its token. Request a new one.
            </p>
          )}
        </form>
      )}
    </AuthCard>
  )
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const [verify, result] = useVerifyEmailMutation()
  const [verified, setVerified] = useState(false)
  const didVerify = useRef(false)
  const token = searchParams.get('token')
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email
  useEffect(() => {
    if (!token || didVerify.current) return
    didVerify.current = true
    void verify({ token })
      .unwrap()
      .then(() => setVerified(true))
      .catch(() => undefined)
  }, [token, verify])
  if (!token)
    return (
      <AuthCard
        title="Verify your email"
        description="One more step before you start."
        footer={
          <Link className="font-semibold text-primary hover:underline" to="/login">
            Back to log in
          </Link>
        }
      >
        <div className="rounded-2xl bg-surface-muted p-5 text-sm leading-6">
          <Mail className="mb-3 size-5 text-primary" />
          <p className="font-semibold">Check your inbox{email ? `, ${email}` : ''}</p>
          <p className="mt-1 text-muted">
            Open the verification link we sent to activate your account.
          </p>
        </div>
      </AuthCard>
    )
  return (
    <AuthCard
      title={
        verified
          ? 'Email verified'
          : result.isLoading
            ? 'Verifying your email…'
            : result.error
              ? 'This link could not be verified'
              : 'Verifying your email…'
      }
      description={
        verified
          ? 'Your account is ready. You can now log in.'
          : result.error
            ? messageFromError(result.error)
            : 'We are confirming your email address.'
      }
    >
      <div className="space-y-4 text-center">
        <CheckCircle2 className={cn('mx-auto size-10', verified ? 'text-success' : 'text-muted')} />
        {verified && (
          <Button asChild className="w-full">
            <Link to="/login">Continue to log in</Link>
          </Button>
        )}
        {result.error && (
          <Button asChild variant="outline" className="w-full">
            <Link to="/register">Create a new account</Link>
          </Button>
        )}
      </div>
    </AuthCard>
  )
}
