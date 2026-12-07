import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'

import { postWithCsrf } from '../lib/api'
import { buildAuthPath, getRoomReturnPath } from '../lib/authNavigation'
import { useI18n } from '../lib/i18nContext'

const fields = [
  { name: 'first_name', labelKa: 'სახელი', labelEn: 'First name', type: 'text', autoComplete: 'given-name', maxLength: 150 },
  { name: 'last_name', labelKa: 'გვარი', labelEn: 'Last name', type: 'text', autoComplete: 'family-name', maxLength: 150 },
  { name: 'username', labelKa: 'მომხმარებლის სახელი', labelEn: 'Username', type: 'text', autoComplete: 'username', maxLength: 150 },
  { name: 'email', labelKa: 'ელფოსტა', labelEn: 'Email', type: 'email', autoComplete: 'email', maxLength: 254 },
  { name: 'phone', labelKa: 'ტელეფონი', labelEn: 'Phone', type: 'tel', autoComplete: 'tel', maxLength: 20 },
  { name: 'password', labelKa: 'პაროლი', labelEn: 'Password', type: 'password', autoComplete: 'new-password' },
  { name: 'password_confirm', labelKa: 'გაიმეორეთ პაროლი', labelEn: 'Confirm password', type: 'password', autoComplete: 'new-password' },
] as const

type RegistrationErrors = Record<string, string | string[]>

function errorText(value: string | string[] | undefined) {
  return Array.isArray(value) ? value.join(' ') : value
}

export default function RegisterPage() {
  const { t } = useI18n()
  const [searchParams] = useSearchParams()
  const returnPath = getRoomReturnPath(searchParams.get('next'))
  const loginPath = buildAuthPath('/login', returnPath)

  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<RegistrationErrors>({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [registered, setRegistered] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const data = Object.fromEntries(new FormData(event.currentTarget))
    setErrors({})
    setError('')

    if (data.password !== data.password_confirm) {
      setErrors({ password_confirm: t('პაროლები ერთმანეთს არ ემთხვევა.', 'Passwords do not match.') })
      return
    }

    setSubmitting(true)

    try {
      const response = await postWithCsrf('/api/auth/register/', data)

      if (response.status === 400) {
        const details: RegistrationErrors | null =
          await response.json().catch(() => null)

        if (details && Object.keys(details).length > 0) {
          setErrors(details)
        } else {
          setError(t('შეამოწმეთ რეგისტრაციის მონაცემები.', 'Please check your registration details.'))
        }

        return
      }

      if (!response.ok) {
        setError(t('რეგისტრაცია ვერ მოხერხდა. სცადეთ ხელახლა.', 'Registration failed. Please try again.'))
        return
      }

      setRegistered(true)
    } catch {
      setError(t('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not connect to the server.'))
    } finally {
      setSubmitting(false)
    }
  }

  const formError =
    error || errorText(errors.detail) || errorText(errors.non_field_errors)

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <section className="d-panel space-y-5 sm:p-8">
        <h1 className="d-title">{t('რეგისტრაცია', 'Sign up')}</h1>

        {registered ? (
          <div className="space-y-3">
            <p role="status">
              {t('ანგარიში შეიქმნა. ახლა შეგიძლიათ შეხვიდეთ.', 'Account created. You can now sign in.')}
            </p>
            <Link to={loginPath} className="font-medium text-brand underline">
              {returnPath
                ? t('შესვლა და დაჯავშნის გაგრძელება', 'Sign in and continue booking')
                : t('შესვლის გვერდი', 'Go to sign in')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => {
                const message = errorText(errors[field.name])
                const errorId = `${field.name}-error`

                return (
                  <div key={field.name} className="space-y-1">
                    <label htmlFor={field.name} className="block text-sm font-medium">
                      {t(field.labelKa, field.labelEn)}
                    </label>
                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type === 'password' && showPassword ? 'text' : field.type}
                      autoComplete={field.autoComplete}
                      maxLength={'maxLength' in field ? field.maxLength : undefined}
                      required
                      disabled={submitting}
                      aria-invalid={Boolean(message)}
                      aria-describedby={message ? errorId : undefined}
                      className="d-control"
                    />
                    {message && (
                      <p id={errorId} role="alert" className="text-sm text-red-700">
                        {message}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>

            <label className="flex w-fit items-center gap-2 text-sm">
              <input type="checkbox" checked={showPassword} className="size-4 accent-brand"
                onChange={(event) => setShowPassword(event.target.checked)} />
              {t('პაროლების ჩვენება', 'Show passwords')}
            </label>

            {formError && (
              <p role="alert" className="text-sm text-red-700">{formError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="d-button"
            >
              {submitting ? t('ანგარიში იქმნება…', 'Creating account…') : t('ანგარიშის შექმნა', 'Create account')}
            </button>

            <p className="text-sm">
              {t('უკვე გაქვთ ანგარიში?', 'Already have an account?')}{' '}
              <Link to={loginPath} className="font-medium text-brand underline">
                {t('შედით', 'Sign in')}
              </Link>
            </p>
          </form>
        )}
      </section>
    </main>
  )
}