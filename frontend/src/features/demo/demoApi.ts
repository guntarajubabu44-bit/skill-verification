import { apiClient } from '@/lib/apiClient'
export const demoApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getDemoStatus: builder.query<{ status: string; message: string }, void>({
      query: () => 'demo/status',
      transformResponse: (response: { data: { status: string; message: string } }) => response.data,
    }),
  }),
})
export const { useGetDemoStatusQuery } = demoApi
