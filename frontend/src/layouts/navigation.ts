import type { AppRole } from '@/lib/auth'

export const navigation: Record<AppRole, { label: string; path: string }[]> = {
  learner: [
    { label: 'Dashboard', path: '/learner/dashboard' },
    { label: 'Challenges', path: '/learner/challenges' },
    { label: 'My Submissions', path: '/learner/submissions' },
    { label: 'Credentials', path: '/learner/credentials' },
    { label: 'Portfolio', path: '/learner/portfolio' },
    { label: 'Jobs', path: '/learner/jobs' },
    { label: 'Chats', path: '/learner/chats' },
    { label: 'Leaderboard', path: '/learner/leaderboard' },
    { label: 'AI Assistant', path: '/learner/ai' },
    { label: 'Payments', path: '/learner/payments' },
  ],
  verifier: [
    { label: 'Dashboard', path: '/verifier/dashboard' },
    { label: 'Review Queue', path: '/verifier/review-queue' },
    { label: 'My Reviews', path: '/verifier/reviews' },
    { label: 'Calls', path: '/verifier/calls' },
    { label: 'Chats', path: '/verifier/chats' },
    { label: 'Earnings', path: '/verifier/earnings' },
    { label: 'Profile', path: '/verifier/profile' },
  ],
  employer: [
    { label: 'Dashboard', path: '/employer/dashboard' },
    { label: 'Candidates', path: '/employer/candidates' },
    { label: 'Jobs', path: '/employer/jobs' },
    { label: 'API Keys', path: '/employer/api-keys' },
    { label: 'Usage', path: '/employer/usage' },
  ],
  admin: [
    { label: 'Dashboard', path: '/admin/dashboard' },
    { label: 'Users', path: '/admin/users' },
    { label: 'Verifiers', path: '/admin/verifiers' },
    { label: 'Challenges', path: '/admin/challenges' },
    { label: 'Disputes', path: '/admin/disputes' },
    { label: 'Payments', path: '/admin/payments' },
    { label: 'Credentials', path: '/admin/credentials' },
    { label: 'Audit Logs', path: '/admin/audit-logs' },
  ],
}
