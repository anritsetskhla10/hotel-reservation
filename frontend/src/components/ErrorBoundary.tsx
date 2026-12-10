import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
}

type State = {
  hasError: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info)
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en'

    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <section role="alert" className="d-panel space-y-4 sm:p-8">
          <p className="text-sm font-semibold text-brand">
            {isEn ? 'Something went wrong' : 'დაფიქსირდა მოულოდნელი შეცდომა'}
          </p>
          <h1 className="d-title">
            {isEn ? 'We could not display this page' : 'გვერდის ჩვენება ვერ მოხერხდა'}
          </h1>
          <p className="text-sm leading-relaxed text-stone-600">
            {isEn
              ? 'Try reloading the page or return to the home page. Your saved data and bookings are safe.'
              : 'სცადეთ გვერდის განახლება ან დაბრუნდით მთავარ გვერდზე. თქვენი მონაცემები და ჯავშნები უსაფრთხოდაა.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="d-button"
            >
              {isEn ? 'Reload page' : 'გვერდის განახლება'}
            </button>
            <a href="/" className="d-button d-secondary">
              {isEn ? 'Back to home' : 'მთავარ გვერდზე დაბრუნება'}
            </a>
          </div>
        </section>
      </main>
    )
  }
}
