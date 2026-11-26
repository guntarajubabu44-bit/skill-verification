import { useEffect, useRef, type ReactNode } from 'react'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import { loggedOut, sessionEstablished, sessionResolved, tokenReceived } from '@/lib/auth'
import { useLazyGetMeQuery, useRefreshSessionMutation } from '@/features/auth/authApi'
import { SplashScreen } from '@/components/SplashScreen'

export function SessionBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.sessionStatus)
  const [refreshSession] = useRefreshSessionMutation()
  const [getMe] = useLazyGetMeQuery()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void (async () => {
      try {
        const { accessToken } = await refreshSession().unwrap()
        dispatch(tokenReceived(accessToken))
        const { user } = await getMe(undefined, false).unwrap()
        dispatch(sessionEstablished({ user }))
      } catch {
        dispatch(loggedOut())
      } finally {
        dispatch(sessionResolved())
      }
    })()
  }, [dispatch, getMe, refreshSession])

  if (status === 'loading') return <SplashScreen />
  return children
}
