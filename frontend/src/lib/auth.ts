import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type AppRole = 'learner' | 'verifier' | 'employer' | 'admin'
export type AuthUser = {
  _id: string
  name: string
  email: string
  role: AppRole
  avatarUrl?: string | null
  emailVerified?: boolean
}
type AuthState = {
  accessToken: string | null
  user: AuthUser | null
  authenticated: boolean
  sessionStatus: 'loading' | 'ready'
}
const initialState: AuthState = {
  accessToken: localStorage.getItem('accessToken'),
  user: null,
  authenticated: false,
  sessionStatus: 'loading',
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    tokenReceived(state, action: PayloadAction<string>) {
      state.accessToken = action.payload
      state.authenticated = true
      localStorage.setItem('accessToken', action.payload)
    },
    sessionEstablished(state, action: PayloadAction<{ user: AuthUser; accessToken?: string }>) {
      state.user = action.payload.user
      state.authenticated = true
      state.sessionStatus = 'ready'
      if (action.payload.accessToken) {
        state.accessToken = action.payload.accessToken
        localStorage.setItem('accessToken', action.payload.accessToken)
      }
    },
    sessionResolved(state) {
      state.sessionStatus = 'ready'
    },
    loggedOut(state) {
      state.accessToken = null
      state.user = null
      state.authenticated = false
      state.sessionStatus = 'ready'
      localStorage.removeItem('accessToken')
    },
  },
})

export const { loggedOut, sessionEstablished, sessionResolved, tokenReceived } = authSlice.actions
export default authSlice.reducer
