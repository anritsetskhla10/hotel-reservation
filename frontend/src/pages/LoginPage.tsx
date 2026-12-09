import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { postWithCsrf } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { buildAuthPath, getRoomReturnPath } from '../lib/authNavigation'
import { useI18n } from '../lib/i18nContext'

const inputClass = 'd-control'

export default function LoginPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { refreshAuth } = useAuth()
  const [searchParams] = useSearchParams()
  const returnPath = getRoomReturnPath(searchParams.get('next'))
  const registerPath = buildAuthPath('/register', returnPath)

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submitCredentials(username: FormDataEntryValue | string | null, password: FormDataEntryValue | string | null) {
    if (submitting) return

    setSubmitting(true)
    setError('')

    try {
      const response = await postWithCsrf('/api/auth/login/', {
        username,
        password,
      })

      if (response.status === 400) {
        setError(t('შეამოწმეთ მომხმარებლის სახელი და პაროლი.', 'Check your username and password.'))
        return
      }

      if (response.status === 403) {
        const denial: { code?: string; detail?: string } | null =
          await response.json().catch(() => null)

        if (denial?.code === 'admin_only' && denial.detail) {
          setError(denial.detail)
          return
        }
      }

      if (!response.ok) {
        setError(t('შესვლა ვერ მოხერხდა. სცადეთ ხელახლა.', 'Sign in failed. Please try again.'))
        return
      }

      await refreshAuth()
      navigate(returnPath ?? '/profile', { replace: true })
    } catch {
      setError(t('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not connect to the server.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    await submitCredentials(fields.get('username'), fields.get('password'))
  }

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="d-panel space-y-4 sm:p-7"
      >
        <h1 className="d-title">{t('შესვლა', 'Sign in')}</h1>

        <label className="block space-y-1">
          <span>{t('მომხმარებლის სახელი', 'Username')}</span>
          <input
            name="username"
            autoComplete="username"
            required
            disabled={submitting}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1">
          <span>{t('პაროლი', 'Password')}</span>
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={submitting}
            className={inputClass}
          />
        </label>

        <label className="flex w-fit items-center gap-2 text-sm">
          <input type="checkbox" checked={showPassword} className="size-4 accent-brand"
            onChange={(event) => setShowPassword(event.target.checked)} />
          {t('პაროლის ჩვენება', 'Show password')}
        </label>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="d-button w-full"
        >
          {submitting ? t('მიმდინარეობს შესვლა…', 'Signing in…') : t('შესვლა', 'Sign in')}
        </button>

        <p className="text-sm">
          {t('ჯერ არ გაქვთ ანგარიში?', "Don't have an account yet?")}{' '}
          <Link to={registerPath} className="font-medium text-brand underline">
            {t('დარეგისტრირდით', 'Sign up')}
          </Link>
        </p>
      </form>

      <section aria-labelledby="demo-login-title" className="d-panel space-y-3 sm:p-6">
        <div className="space-y-1">
          <h2 id="demo-login-title" className="text-sm font-semibold text-ink">
            {t('სწრაფი დემო შესვლა', 'Instant demo access')}
          </h2>
          <p className="text-xs leading-relaxed text-stone-600">
            {t(
              'დატესტე სრული სისტემა ერთი კლიკით რეგისტრაციის გარეშე.',
              'Try the full guest booking or hotel owner dashboard with one click.',
            )}
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitCredentials('demo_guest', 'DemoGuest!2026')}
            className="d-button d-secondary w-full text-xs"
          >
            {t('სტუმრის დემო', 'Demo Guest')}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitCredentials('demo_owner', 'DemoOwner!2026')}
            className="d-button d-secondary w-full text-xs"
          >
            {t('მფლობელის დემო', 'Demo Owner')}
          </button>
        </div>
      </section>
    </main>
  )
}
