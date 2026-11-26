import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from '@/components/common'

type Props = { children: ReactNode }
type State = { hasError: boolean }
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }
  static getDerivedStateFromError(): State {
    return { hasError: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error boundary caught an error', error, info.componentStack)
  }
  render() {
    return this.state.hasError ? (
      <main className="mx-auto max-w-3xl p-8">
        <ErrorState
          title="The page could not be displayed"
          description="Refresh the page or return home."
          onRetry={() => this.setState({ hasError: false })}
        />
      </main>
    ) : (
      this.props.children
    )
  }
}
