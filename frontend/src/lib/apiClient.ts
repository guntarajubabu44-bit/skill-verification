import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { loggedOut, tokenReceived } from '@/lib/auth'
import type { RootState } from '@/lib/store'

const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
const rawBaseQuery = fetchBaseQuery({
  baseUrl: baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const auth = (getState() as RootState).auth
    if (auth.authenticated && auth.accessToken) headers.set('authorization', `Bearer ${auth.accessToken}`)
    return headers
  },
})

let refreshRequest: Promise<string | null> | null = null
const getRefreshToken = (
  api: Parameters<BaseQueryFn>[1],
  extraOptions: Parameters<BaseQueryFn>[2],
) => {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const result = await rawBaseQuery({ url: 'auth/refresh', method: 'POST' }, api, extraOptions)
      const body = result.data as
        { data?: { accessToken?: string }; accessToken?: string } | undefined
      const token = body?.data?.accessToken ?? body?.accessToken ?? null
      if (token) api.dispatch(tokenReceived(token))
      return token
    })()
      .catch(() => null)
      .finally(() => {
        refreshRequest = null
      })
  }
  return refreshRequest
}

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions)
  const requestUrl = typeof args === 'string' ? args : args.url
  if (result.error?.status === 401 && requestUrl !== 'auth/refresh') {
    const token = await getRefreshToken(api, extraOptions)
    if (token) result = await rawBaseQuery(args, api, extraOptions)
    else api.dispatch(loggedOut())
  }
  return result
}

export const apiClient = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'User',
    'Challenge',
    'Submission',
    'Review',
    'Credential',
    'Payment',
    'Notification',
    'Chat',
    'Call',
    'Portfolio',
    'Job',
    'Admin',
  ],
  endpoints: () => ({}),
})
