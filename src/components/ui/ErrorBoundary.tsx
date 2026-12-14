import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Page rendering failed:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="mx-auto my-12 max-w-xl rounded-3xl border border-amber-100 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">Щось пішло не так</h1>
          <p className="mt-2 text-slate-600">Сторінку не вдалося завантажити. Спробуйте ще раз або поверніться в каталог.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              onClick={() => this.setState({ hasError: false })}
              type="button"
            >
              Спробувати ще раз
            </button>
            <Link
              className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
              to="/cars"
            >
              Повернутися в каталог
            </Link>
          </div>
        </section>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
