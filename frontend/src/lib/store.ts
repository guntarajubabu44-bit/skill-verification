import { configureStore } from '@reduxjs/toolkit'
import authReducer from '@/lib/auth'
import { apiClient } from '@/lib/apiClient'

export const store = configureStore({
  reducer: { auth: authReducer, [apiClient.reducerPath]: apiClient.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiClient.middleware),
})
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
