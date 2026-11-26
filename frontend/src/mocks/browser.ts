export async function enableMocking() {
  if (import.meta.env.MODE !== 'development' || import.meta.env.VITE_ENABLE_MOCKS !== 'true') return
  const { setupWorker } = await import('msw/browser')
  const { handlers } = await import('./handlers')
  await setupWorker(...handlers).start({ onUnhandledRequest: 'bypass' })
}
