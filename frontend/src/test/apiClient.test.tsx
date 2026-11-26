import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { store } from '@/lib/store'
import { useGetDemoStatusQuery } from '@/features/demo/demoApi'

function QueryProbe() {
  const result = useGetDemoStatusQuery()
  if (result.isLoading || result.isUninitialized) return <p>Loading mock…</p>
  return (
    <p>
      {result.error
        ? JSON.stringify(result.error)
        : result.data?.message || `Query state: ${result.status}`}
    </p>
  )
}

describe('RTK Query base API', () => {
  it('requests and renders the mocked endpoint response', async () => {
    render(
      <Provider store={store}>
        <QueryProbe />
      </Provider>,
    )
    expect(await screen.findByText('Mock API connected through RTK Query.')).toBeInTheDocument()
  })
})
