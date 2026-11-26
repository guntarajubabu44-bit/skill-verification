import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { useSelector } from 'react-redux'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/setup'
import { store } from '@/lib/store'
import { SessionBootstrap } from '@/providers/SessionBootstrap'

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
const learner = {
  _id: 'learner-1',
  name: 'Asha Rao',
  email: 'asha@example.com',
  role: 'learner' as const,
}

function SessionProbe() {
  const auth = useSelector((state: ReturnType<typeof store.getState>) => state.auth)
  return <p>{auth.user ? `${auth.user.name} · ${auth.accessToken}` : 'Signed out'}</p>
}

describe('session bootstrap', () => {
  it('restores the user after refreshing the httpOnly-cookie session', async () => {
    server.use(
      http.post(`${apiUrl}/auth/refresh`, () =>
        HttpResponse.json({ success: true, data: { accessToken: 'fresh-token' } }),
      ),
      http.get(`${apiUrl}/users/me`, () =>
        HttpResponse.json({ success: true, data: { user: learner } }),
      ),
    )
    render(
      <Provider store={store}>
        <SessionBootstrap>
          <SessionProbe />
        </SessionBootstrap>
      </Provider>,
    )
    expect(await screen.findByText('Asha Rao · fresh-token')).toBeInTheDocument()
    expect(store.getState().auth.sessionStatus).toBe('ready')
  })
})
