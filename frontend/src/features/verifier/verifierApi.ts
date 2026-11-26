import { apiClient } from '@/lib/apiClient'
type Envelope<T> = { data: T; meta?: unknown }
export type VerifierPayment = { status: string; verifierSharePaise: number }
export type VerifierProfile = {
  _id: string
  user: string | { _id: string }
  company: string
  jobTitle: string
  yearsExperience: number
  expertise: ({ _id: string; name: string } | string)[]
  linkedinUrl: string
  bio: string
  proofDocs?: { url: string; name: string }[]
  status: string
  isAvailable: boolean
  maxActiveReviews: number
  activeReviews: number
  rating: number
  ratingCount: number
  reviewsCompleted: number
}
export type Review = {
  _id: string
  status: string
  decision: string
  score: number
  feedback: string
  rubricScores: { criterion: string; score: number; maxScore: number; comments?: string }[]
  evidence: { type: string; url: string; name: string; notes?: string }[]
  submission: {
    _id: string
    repoUrl: string
    liveUrl: string
    writeup: string
    files: { _id: string; url: string; name: string; size: number; mimeType: string }[]
    learner?: { _id: string; name: string }
    status?: string
  }
  challenge: {
    _id: string
    title: string
    passingScore: number
    rubric: { criterion: string; description?: string; weight: number; maxScore: number }[]
  }
  learner: { _id: string; name: string }
  createdAt: string
  deadline?: string
  acceptDeadline?: string
}
export const verifierApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getVerifierProfile: builder.query<VerifierProfile, void>({
      query: () => 'verifiers/me',
      transformResponse: (r: Envelope<{ profile: VerifierProfile }>) => r.data.profile,
      providesTags: ['User'],
    }),
    getVerifierPayments: builder.query<VerifierPayment[], void>({
      query: () => 'payments/history',
      transformResponse: (r: Envelope<{ payments: VerifierPayment[] }>) => r.data.payments,
    }),
    applyVerifier: builder.mutation<VerifierProfile, FormData>({
      query: (body) => ({ url: 'verifiers/apply', method: 'POST', body }),
      transformResponse: (r: Envelope<{ profile: VerifierProfile }>) => r.data.profile,
      invalidatesTags: ['User'],
    }),
    updateVerifierProfile: builder.mutation<VerifierProfile, Partial<VerifierProfile>>({
      query: (body) => ({ url: 'verifiers/me', method: 'PATCH', body }),
      transformResponse: (r: Envelope<{ profile: VerifierProfile }>) => r.data.profile,
      invalidatesTags: ['User'],
    }),
    getVerifierRatings: builder.query<
      {
        rating: number
        ratingCount: number
        reviews: { rating: number; comment: string; createdAt: string; learnerName?: string }[]
      },
      string
    >({
      query: (id) => `verifiers/${id}/ratings`,
      transformResponse: (
        r: Envelope<{
          rating: number
          ratingCount: number
          reviews: { rating: number; comment: string; createdAt: string; learnerName?: string }[]
        }>,
      ) => r.data,
    }),
    rateReview: builder.mutation<void, { id: string; rating: number; comment: string }>({
      query: ({ id, ...body }) => ({ url: `reviews/${id}/rate`, method: 'POST', body }),
      invalidatesTags: ['Review'],
    }),
    createReviewDispute: builder.mutation<
      void,
      { reviewId: string; reason: string; category: string }
    >({
      query: (body) => ({ url: 'disputes', method: 'POST', body }),
    }),
    getReviewQueue: builder.query<Review[], void>({
      query: () => 'reviews/queue',
      transformResponse: (r: Envelope<{ reviews: Review[] }>) => r.data.reviews,
      providesTags: ['Review'],
    }),
    getReview: builder.query<Review, string>({
      query: (id) => `reviews/${id}`,
      transformResponse: (r: Envelope<{ review: Review }>) => r.data.review,
      providesTags: (_r, _e, id) => [{ type: 'Review', id }],
    }),
    acceptReview: builder.mutation<Review, string>({
      query: (id) => ({ url: `reviews/${id}/accept`, method: 'POST' }),
      transformResponse: (r: Envelope<{ review: Review }>) => r.data.review,
      invalidatesTags: ['Review'],
    }),
    declineReview: builder.mutation<void, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `reviews/${id}/decline`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Review'],
    }),
    uploadReviewEvidence: builder.mutation<Review, { id: string; file: File; notes?: string }>({
      query: ({ id, file, notes }) => {
        const body = new FormData()
        body.append('file', file)
        if (notes) body.append('notes', notes)
        return { url: `reviews/${id}/evidence`, method: 'POST', body }
      },
      transformResponse: (r: Envelope<{ review: Review }>) => r.data.review,
      invalidatesTags: ['Review'],
    }),
    submitReview: builder.mutation<
      Review,
      {
        id: string
        decision: string
        score: number
        feedback: string
        rubricScores: Review['rubricScores']
        evidence: Review['evidence']
      }
    >({
      query: ({ id, ...body }) => ({ url: `reviews/${id}/submit`, method: 'POST', body }),
      transformResponse: (r: Envelope<{ review: Review }>) => r.data.review,
      invalidatesTags: ['Review'],
    }),
    requestRevision: builder.mutation<
      Review,
      {
        id: string
        feedback: string
        score: number
        rubricScores: Review['rubricScores']
        evidence: Review['evidence']
      }
    >({
      query: ({ id, ...body }) => ({ url: `reviews/${id}/request-revision`, method: 'POST', body }),
      transformResponse: (r: Envelope<{ review: Review }>) => r.data.review,
      invalidatesTags: ['Review'],
    }),
  }),
})
export const {
  useGetVerifierProfileQuery,
  useGetVerifierPaymentsQuery,
  useApplyVerifierMutation,
  useUpdateVerifierProfileMutation,
  useGetVerifierRatingsQuery,
  useRateReviewMutation,
  useCreateReviewDisputeMutation,
  useGetReviewQueueQuery,
  useGetReviewQuery,
  useAcceptReviewMutation,
  useDeclineReviewMutation,
  useUploadReviewEvidenceMutation,
  useSubmitReviewMutation,
  useRequestRevisionMutation,
} = verifierApi
