import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'
import { App } from '@/App'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { store } from '@/lib/store'
import { SocketProvider } from '@/providers/SocketProvider'
import { SessionBootstrap } from '@/providers/SessionBootstrap'
import { ThemeProvider } from '@/providers/ThemeProvider'
import '@/index.css'

async function start() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'true')
    await import('@/mocks/browser').then(({ enableMocking }) => enableMocking())
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Provider store={store}>
        <ThemeProvider>
          <SocketProvider>
            <SessionBootstrap>
              <ErrorBoundary>
                <App />
                <Toaster richColors position="bottom-right" />
              </ErrorBoundary>
            </SessionBootstrap>
          </SocketProvider>
        </ThemeProvider>
      </Provider>
    </React.StrictMode>,
  )
}
start()
