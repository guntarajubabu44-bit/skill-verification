import { apiClient } from '@/lib/apiClient'
import type { AppRole, AuthUser } from '@/lib/auth'

type ApiResponse<T> = { success: boolean; message: string; data: T }
type AuthSession = { user: AuthUser; accessToken: string }
type RegisterResult = { user: AuthUser; verificationToken?: string }
type ProfileResult = { user: AuthUser }
type ForgotResult = { resetToken?: string } | null

export const authApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<
      RegisterResult,
      { name: string; email: string; password: string; role: 'learner' | 'employer' }
    >({
      query: (body) => ({ url: 'auth/register', method: 'POST', body }),
      transformResponse: (response: ApiResponse<RegisterResult>) => response.data,
    }),
    login: builder.mutation<AuthSession, { email: string; password: string }>({
      query: (body) => ({ url: 'auth/login', method: 'POST', body }),
      transformResponse: (response: ApiResponse<AuthSession>) => response.data,
    }),
    refreshSession: builder.mutation<{ accessToken: string }, void>({
      query: () => ({ url: 'auth/refresh', method: 'POST' }),
      transformResponse: (response: ApiResponse<{ accessToken: string }>) => response.data,
    }),
    logout: builder.mutation<void, void>({ query: () => ({ url: 'auth/logout', method: 'POST' }) }),
    forgotPassword: builder.mutation<ForgotResult, { email: string }>({
      query: (body) => ({ url: 'auth/forgot-password', method: 'POST', body }),
      transformResponse: (response: ApiResponse<ForgotResult>) => response.data,
    }),
    resetPassword: builder.mutation<void, { token: string; password: string }>({
      query: (body) => ({ url: 'auth/reset-password', method: 'POST', body }),
    }),
    verifyEmail: builder.mutation<void, { token: string }>({
      query: (body) => ({ url: 'auth/verify-email', method: 'POST', body }),
    }),
    getMe: builder.query<ProfileResult, void>({
      query: () => 'users/me',
      transformResponse: (response: ApiResponse<ProfileResult>) => response.data,
      providesTags: ['User'],
    }),
    updateMe: builder.mutation<ProfileResult, { name?: string; avatarUrl?: string | null }>({
      query: (body) => ({ url: 'users/me', method: 'PATCH', body }),
      transformResponse: (response: ApiResponse<ProfileResult>) => response.data,
      invalidatesTags: ['User'],
    }),
    changePassword: builder.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: 'users/me/password', method: 'PATCH', body }),
    }),
  }),
})

export const {
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useRefreshSessionMutation,
  useRegisterMutation,
  useResetPasswordMutation,
  useUpdateMeMutation,
  useVerifyEmailMutation,
} = authApi
export type { AppRole }
