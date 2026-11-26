import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { PublicLayout } from '@/layouts/PublicLayout'
import { useAppSelector } from '@/lib/hooks'
import { navigation } from '@/layouts/navigation'
import { SplashScreen } from '@/components/SplashScreen'
import type { AppRole } from '@/lib/auth'
import { CallProvider } from '@/providers/CallProvider'

const LoginPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((module) => ({ default: module.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((module) => ({ default: module.RegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((module) => ({ default: module.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((module) => ({ default: module.ResetPasswordPage })),
)
const VerifyEmailPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((module) => ({ default: module.VerifyEmailPage })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const ForbiddenPage = lazy(() =>
  import('@/pages/ForbiddenPage').then((module) => ({ default: module.ForbiddenPage })),
)
const UiShowcasePage = lazy(() =>
  import('@/pages/UiShowcasePage').then((module) => ({ default: module.UiShowcasePage })),
)
const ChallengeCatalogPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.ChallengeCatalogPage })),
)
const ChallengeDetailPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.ChallengeDetailPage })),
)
const SubmissionWizardPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.SubmissionWizardPage })),
)
const SubmissionListPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.SubmissionListPage })),
)
const SubmissionDetailPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.SubmissionDetailPage })),
)
const LearnerDashboardPage = lazy(() =>
  import('@/pages/learning/ChallengePages').then((m) => ({ default: m.LearnerDashboardPage })),
)
const VerifierApplyPage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.VerifierApplyPage })),
)
const VerifierStatusPage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.VerifierStatusPage })),
)
const VerifierDashboardPage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.VerifierDashboardPage })),
)
const VerifierQueuePage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.VerifierQueuePage })),
)
const ReviewWorkspacePage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.ReviewWorkspacePage })),
)
const VerifierProfilePage = lazy(() =>
  import('@/pages/verifier/VerifierPages').then((m) => ({ default: m.VerifierProfilePage })),
)
const LearnerPaymentsPage = lazy(() =>
  import('@/pages/payments/PaymentPages').then((m) => ({ default: m.LearnerPaymentsPage })),
)
const VerifierEarningsPage = lazy(() =>
  import('@/pages/payments/PaymentPages').then((m) => ({ default: m.VerifierEarningsPage })),
)
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationPages').then((m) => ({ default: m.NotificationsPage })),
)
const NotificationPreferencesPage = lazy(() =>
  import('@/pages/NotificationPages').then((m) => ({ default: m.NotificationPreferencesPage })),
)
const ChatPage = lazy(() => import('@/pages/ChatPages').then((m) => ({ default: m.ChatPage })))
const CallsPage = lazy(() => import('@/pages/CallPages').then((m) => ({ default: m.CallsPage })))
const CallLobbyPage = lazy(() =>
  import('@/pages/CallPages').then((m) => ({ default: m.CallLobbyPage })),
)
const CallRoomPage = lazy(() =>
  import('@/pages/CallPages').then((m) => ({ default: m.CallRoomPage })),
)
const CallSummaryPage = lazy(() =>
  import('@/pages/CallPages').then((m) => ({ default: m.CallSummaryPage })),
)

export function RequireAuth({ roles }: { roles?: AppRole[] }) {
  const { user, sessionStatus } = useAppSelector((state) => state.auth)
  const location = useLocation()
  if (sessionStatus === 'loading') return <SplashScreen />
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: `${location.pathname}${location.search}` }}
      />
    )
  if (roles && !roles.includes(user.role))
    return <Navigate to="/403" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function CurrentRoleHome() {
  const role = useAppSelector((state) => state.auth.user?.role)
  return (
    <Navigate
      to={role === 'learner' ? '/dashboard' : role ? `/${role}/dashboard` : '/login'}
      replace
    />
  )
}

function PublicOnly() {
  const user = useAppSelector((state) => state.auth.user)
  return user ? <Navigate to={`/${user.role}/dashboard`} replace /> : <Outlet />
}

function RoleWorkspacePage() {
  const location = useLocation()
  const user = useAppSelector((state) => state.auth.user)
  const role = user?.role
  const page = role ? navigation[role].find((item) => item.path === location.pathname) : undefined
  if (!user || !page) return <Navigate to="/404" replace />
  const dashboard = page.label === 'Dashboard'
  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          {role} workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {dashboard ? `Welcome, ${user.name.split(' ')[0]}` : page.label}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {dashboard
            ? 'Your workspace is ready. Choose an area from the navigation to get started.'
            : `${page.label} tools are coming soon. Your account and workspace are ready to use.`}
        </p>
      </header>
      <div className="rounded-2xl border bg-surface p-6">
        <h2 className="font-semibold">
          {dashboard ? 'Your workspace' : `${page.label} workspace`}
        </h2>
        <p className="mt-2 text-sm text-muted">
          This shell is in place. Feature workflows will appear here as they are added.
        </p>
      </div>
    </section>
  )
}

function ProtectedRoutes() {
  return (
    <Route element={<RequireAuth />}>
      <Route element={<AppLayout />}>
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/notifications" element={<NotificationPreferencesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/chats" element={<ChatPage />} />
        <Route path="/calls" element={<CallsPage />} />
        <Route path="/calls/:id/lobby" element={<CallLobbyPage />} />
        <Route path="/calls/:id/summary" element={<CallSummaryPage />} />
        <Route path="/calls/:id" element={<CallRoomPage />} />
        <Route path="/verifier/apply" element={<VerifierApplyPage />} />
        <Route path="/verifier/status" element={<VerifierStatusPage />} />
        <Route element={<RequireAuth roles={['verifier']} />}>
          <Route path="/verifier/dashboard" element={<VerifierDashboardPage />} />
          <Route path="/verifier/profile" element={<VerifierProfilePage />} />
          <Route path="/verifier/earnings" element={<VerifierEarningsPage />} />
          <Route path="/earnings" element={<VerifierEarningsPage />} />
          <Route path="/verifier/chats" element={<ChatPage />} />
          <Route path="/verifier/calls" element={<CallsPage />} />
          <Route path="/verifier/review-queue" element={<Navigate to="/reviews/queue" replace />} />
          <Route path="/reviews/queue" element={<VerifierQueuePage />} />
          <Route path="/reviews/:id" element={<ReviewWorkspacePage />} />
        </Route>
        <Route element={<RequireAuth roles={['learner']} />}>
          <Route path="/dashboard" element={<LearnerDashboardPage />} />
          <Route path="/challenges" element={<ChallengeCatalogPage />} />
          <Route path="/challenges/:id" element={<ChallengeDetailPage />} />
          <Route path="/challenges/:id/submit" element={<SubmissionWizardPage />} />
          <Route path="/submissions" element={<SubmissionListPage />} />
          <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
          <Route path="/learner/payments" element={<LearnerPaymentsPage />} />
          <Route path="/payments" element={<LearnerPaymentsPage />} />
          <Route path="/learner/chats" element={<ChatPage />} />
          <Route path="/learner/calls" element={<CallsPage />} />
          <Route path="/learner/challenges" element={<Navigate to="/challenges" replace />} />
          <Route path="/learner/submissions" element={<Navigate to="/submissions" replace />} />
          <Route path="/learner/dashboard" element={<Navigate to="/dashboard" replace />} />
        </Route>
        {(['learner', 'verifier', 'employer', 'admin'] as const).map((role) => (
          <Route key={role} element={<RequireAuth roles={[role]} />}>
            {navigation[role]
              .filter(
                ({ path }) =>
                  ![
                    '/learner/payments',
                    '/verifier/earnings',
                    '/learner/chats',
                    '/verifier/chats',
                    '/verifier/calls',
                    '/learner/calls',
                  ].includes(path),
              )
              .map((item) => (
                <Route key={item.path} path={item.path} element={<RoleWorkspacePage />} />
              ))}
          </Route>
        ))}
      </Route>
    </Route>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <CallProvider>
        <Suspense fallback={<SplashScreen />}>
          <Routes>
            <Route element={<PublicOnly />}>
              <Route element={<PublicLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
              </Route>
            </Route>
            {ProtectedRoutes()}
            <Route path="/" element={<CurrentRoleHome />} />
            <Route path="/dev/ui" element={<UiShowcasePage />} />
            <Route path="/403" element={<ForbiddenPage />} />
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </CallProvider>
    </BrowserRouter>
  )
}
