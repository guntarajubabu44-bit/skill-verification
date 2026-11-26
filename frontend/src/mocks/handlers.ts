import { http, HttpResponse } from 'msw'
const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
export const handlers = [
  http.get(`${apiUrl}/demo/status`, () =>
    HttpResponse.json({
      success: true,
      data: { status: 'ready', message: 'Mock API connected through RTK Query.' },
    }),
  ),
]
