import { Component, ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[TwinMind] Page error:', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
          <div className="w-10 h-10 rounded-full bg-red-950/40 border border-red-500/20 flex items-center justify-center">
            <span className="text-red-400 text-lg">!</span>
          </div>
          <div>
            <p className="text-[13px] font-medium text-white/70">Something went wrong</p>
            <p className="text-[11px] text-white/30 mt-1 max-w-xs">
              {this.state.error.message || 'An unexpected error occurred on this page.'}
            </p>
          </div>
          <button
            onClick={this.reset}
            className="px-4 py-2 text-[11px] rounded-lg border border-white/[0.08] text-white/45 hover:text-white/70 hover:border-white/[0.14] transition-all"
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
