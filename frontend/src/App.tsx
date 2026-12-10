import { BrowserRouter, Route, Routes, Navigate, Link } from 'react-router'
import AuthProvider from './components/AuthProvider'
import ErrorBoundary from './components/ErrorBoundary'
import I18nProvider from './components/I18nProvider'
import ThemeProvider from './components/ThemeProvider'
import { useI18n } from './lib/i18nContext'
import HotelsPage from './pages/HotelsPage'
import HotelDetailPage from './pages/HotelDetailPage'
import SiteHeader from './components/SiteHeader'
import RoomsPage from './pages/RoomsPage'
import RoomDetailPage from './pages/RoomDetailPage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import HomePage from './pages/HomePage'
import SiteFooter from './components/SiteFooter'
import InfoPage from './pages/InfoPage'

function NotFoundPage() {
  const { t } = useI18n()
  return (
    <main className="mx-auto max-w-xl px-4 py-14">
      <div className="d-panel space-y-4 sm:p-8">
        <p className="text-sm font-semibold text-brand">404</p>
        <h1 className="d-title">{t('გვერდი ვერ მოიძებნა', 'Page not found')}</h1>
        <p className="text-sm leading-relaxed text-stone-600">
          {t(
            'მითითებული მისამართი არ არსებობს ან შეიცვალა. შეგიძლიათ დაბრუნდეთ მთავარზე ან დაათვალიეროთ სასტუმროები.',
            'The page you are looking for does not exist or has been moved. Return home or browse available stays.',
          )}
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Link to="/" className="d-button">
            {t('მთავარ გვერდზე დაბრუნება', 'Back to home')}
          </Link>
          <Link to="/hotels" className="d-button d-secondary">
            {t('სასტუმროები', 'Browse hotels')}
          </Link>
          <Link to="/rooms" className="d-button d-secondary">
            {t('ნომრები', 'Browse rooms')}
          </Link>
        </div>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <I18nProvider>
            <AuthProvider>
              <div className="flex min-h-screen flex-col">
                <SiteHeader />
                <div className="flex-1">
                  <ErrorBoundary>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/hotels" element={<HotelsPage />} />
                      <Route path="/hotels/:id" element={<HotelDetailPage />} />
                      <Route path="/rooms" element={<RoomsPage />} />
                      <Route path="/rooms/:id" element={<RoomDetailPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/bookings" element={<Navigate to="/profile?tab=bookings" replace />} />
                      <Route path="/about" element={<InfoPage page="about" />} />
                      <Route path="/help" element={<InfoPage page="help" />} />
                      <Route path="/contact" element={<InfoPage page="contact" />} />
                      <Route path="/terms" element={<InfoPage page="terms" />} />
                      <Route path="/privacy" element={<InfoPage page="privacy" />} />
                      <Route path="/cookies" element={<InfoPage page="cookies" />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </ErrorBoundary>
                </div>
                <SiteFooter />
              </div>
            </AuthProvider>
          </I18nProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
