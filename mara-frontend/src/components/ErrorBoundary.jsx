import { Component } from 'react'
import { RefreshCw } from 'lucide-react'

/**
 * Catches render-time errors so a single broken panel cannot blank the app.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Surfaced in the browser console for debugging; no external reporting.
    console.error('Interface error:', error, info?.componentStack)
  }

  handleReset = () => {
    this.setState({ error: null })
    if (this.props.onReset) this.props.onReset()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="glass glass-sheen mx-auto my-10 max-w-lg rounded-3xl p-7 text-center">
        <h2 className="font-display text-lg font-semibold">This panel stopped rendering</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {error.message || 'An unexpected error occurred while drawing this view.'}
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="btn-outline mx-auto mt-5"
        >
          <RefreshCw className="h-4 w-4" />
          Reload the panel
        </button>
      </div>
    )
  }
}

export default ErrorBoundary
