import { apiClient } from '@/lib/apiClient'

type Envelope<T> = {
  data: T
  meta?: { page?: number; currentPage?: number; totalPages?: number; totalDocs?: number }
}
export type Skill = { _id: string; name: string; slug: string }
export type Challenge = {
  _id: string
  slug: string
  title: string
  description: string
  skill: Skill | string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  rubric: {
    _id?: string
    criterion: string
    description?: string
    weight: number
    maxScore: number
  }[]
  deliverables: string[]
  estimatedHours: number
  reviewFee: number
  passingScore: number
  status?: string
  attemptsUsed?: number
  attemptsLeft?: number
  maxAttempts?: number
}
export type Submission = {
  _id: string
  attempt: number
  repoUrl: string
  liveUrl: string
  writeup: string
  files: { _id?: string; url: string; name: string; size: number; mimeType: string }[]
  status: string
  revisionHistory: {
    attempt: number
    repoUrl?: string
    liveUrl?: string
    writeup?: string
    submittedAt: string
    note?: string
  }[]
  challenge: Challenge | string
  createdAt: string
  updatedAt: string
  submittedAt?: string
  review?: { _id: string; feedback?: string; score?: number; status?: string; decision?: string }
}
export type Page<T> = { items: T[]; page: number; pages: number; total: number }
export type LeaderboardItem = { user: { _id: string }; points: number; credentialsCount: number }
const pageFrom = <T>(response: Envelope<{ challenges?: T[]; submissions?: T[] }>): Page<T> => ({
  items: (response.data.challenges || response.data.submissions || []) as T[],
  page: response.meta?.currentPage || response.meta?.page || 1,
  pages: response.meta?.totalPages || 1,
  total: response.meta?.totalDocs || 0,
})

export const learningApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getChallenges: builder.query<Page<Challenge>, Record<string, string | number | undefined>>({
      query: (params) => ({
        url: 'challenges',
        params: Object.fromEntries(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
        ),
      }),
      transformResponse: pageFrom<Challenge>,
      providesTags: ['Challenge'],
    }),
    getChallenge: builder.query<Challenge, string>({
      query: (id) => `challenges/${id}`,
      transformResponse: (r: Envelope<{ challenge: Challenge }>) => r.data.challenge,
      providesTags: (_r, _e, id) => [{ type: 'Challenge', id }],
    }),
    getSkills: builder.query<Skill[], void>({
      query: () => 'skills?limit=100&sort=name',
      transformResponse: (r: Envelope<{ skills: Skill[] }>) => r.data.skills,
    }),
    getMyBadges: builder.query<unknown[], void>({
      query: () => 'badges/me',
      transformResponse: (response: Envelope<unknown[]>) => response.data,
    }),
    getLeaderboard: builder.query<LeaderboardItem[], { page?: number; limit?: number }>({
      query: (params) => ({ url: 'leaderboard', params }),
      transformResponse: (response: Envelope<{ entries: LeaderboardItem[] }>) =>
        response.data.entries,
    }),
    createSubmission: builder.mutation<
      Submission,
      { challengeId: string; repoUrl: string; liveUrl: string; writeup: string }
    >({
      query: ({ challengeId, ...body }) => ({
        url: `challenges/${challengeId}/submissions`,
        method: 'POST',
        body,
      }),
      transformResponse: (r: Envelope<{ submission: Submission }>) => r.data.submission,
      invalidatesTags: ['Submission'],
    }),
    getSubmissions: builder.query<Page<Submission>, Record<string, string | number | undefined>>({
      query: (params) => ({
        url: 'submissions',
        params: Object.fromEntries(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
        ),
      }),
      transformResponse: pageFrom<Submission>,
      providesTags: ['Submission'],
    }),
    getSubmission: builder.query<Submission, string>({
      query: (id) => `submissions/${id}`,
      transformResponse: (r: Envelope<{ submission: Submission }>) => r.data.submission,
      providesTags: (_r, _e, id) => [{ type: 'Submission', id }],
    }),
    updateSubmission: builder.mutation<
      Submission,
      {
        id: string
        repoUrl?: string
        liveUrl?: string
        writeup?: string
        submit?: boolean
        note?: string
      }
    >({
      query: ({ id, ...body }) => ({ url: `submissions/${id}`, method: 'PUT', body }),
      transformResponse: (r: Envelope<{ submission: Submission }>) => r.data.submission,
      invalidatesTags: ['Submission'],
    }),
  }),
})
export const {
  useGetChallengesQuery,
  useGetChallengeQuery,
  useGetSkillsQuery,
  useGetMyBadgesQuery,
  useGetLeaderboardQuery,
  useCreateSubmissionMutation,
  useGetSubmissionsQuery,
  useGetSubmissionQuery,
  useUpdateSubmissionMutation,
} = learningApi
