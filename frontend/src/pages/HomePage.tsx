import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import RoomCard from '../components/RoomCard'
import { CardGridSkeleton } from '../components/SkeletonCards'
import { getJson } from '../lib/api'
import { todayInTbilisi } from '../lib/bookingDates'
import { useI18n } from '../lib/i18nContext'
import type { City, Room } from '../types/api'

const pageWidth = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const heroPhoto = '/images/tbilisi-hero.png'
const preferredCities = ['თბილისი', 'ბათუმი', 'ყაზბეგი', 'ქუთაისი', 'სიღნაღი', 'მესტია']

const cityDescriptionsKa: Record<string, string> = {
  თბილისი: 'ძველი უბნები, ხის აივნები და გასეირნება მტკვრის გასწვრივ.',
  ბათუმი: 'სანაპირო, ბულვარი და საღამოს გასეირნება ზღვის პირას.',
  ქუთაისი: 'შიდა ეზოები, ძველი ქუჩები და სეირნობა რიონის გასწვრივ.',
  ყაზბეგი: 'მყინვარწვერის ხედები, მთის ბილიკები და სუფთა ჰაერი.',
  სიღნაღი: 'ალაზნის ველის პანორამა, ვენახები და კახური მასპინძლობა.',
  მესტია: 'სვანური კოშკები, კავკასიონის მწვერვალები და მთის კულტურა.',
}

const cityDescriptionsEn: Record<string, string> = {
  თბილისი: 'Historic quarters, carved wooden balconies, and walks along the Mtkvari.',
  ბათუმი: 'Black Sea coastline, palm-lined boulevard, and seaside sunsets.',
  ქუთაისი: 'Quiet green courtyards, ancient streets, and strolls by the Rioni.',
  ყაზბეგი: 'Views of Mount Kazbek, alpine hiking trails, and crisp mountain air.',
  სიღნაღი: 'Alazani Valley panoramas, hilltop walls, and Kakhetian hospitality.',
  მესტია: 'Medieval Svan stone towers, high Caucasus peaks, and alpine culture.',
}

const textLink =
  'inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline underline-offset-4 hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand'

export default function HomePage() {
  const { locale, t, cityName } = useI18n()
  const navigate = useNavigate()
  const [cities, setCities] = useState<City[]>([])
  const [rooms, setRooms] = useState<Room[] | null>(null)
  const [roomsError, setRoomsError] = useState(false)
  const [searchCity, setSearchCity] = useState('')
  const [searchCheckIn, setSearchCheckIn] = useState('')
  const [searchCheckOut, setSearchCheckOut] = useState('')
  const [searchGuests, setSearchGuests] = useState('2')
  const [searchError, setSearchError] = useState('')
  const today = todayInTbilisi()

  function handleQuickSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if ((searchCheckIn && !searchCheckOut) || (!searchCheckIn && searchCheckOut)) {
      setSearchError(t('მიუთითეთ შესვლისა და გასვლის ორივე თარიღი.', 'Please select both check-in and check-out dates.'))
      return
    }
    if (searchCheckIn && searchCheckIn < today) {
      setSearchError(t('შესვლის თარიღი წარსულში არ უნდა იყოს.', 'Check-in date cannot be in the past.'))
      return
    }
    if (searchCheckIn && searchCheckOut && searchCheckOut <= searchCheckIn) {
      setSearchError(t('გასვლის თარიღი შესვლაზე გვიან უნდა იყოს.', 'Check-out date must be after check-in.'))
      return
    }
    setSearchError('')
    const params = new URLSearchParams()
    if (searchCity) params.set('city', searchCity)
    if (searchCheckIn) params.set('check_in', searchCheckIn)
    if (searchCheckOut) params.set('check_out', searchCheckOut)
    if (searchGuests && Number(searchGuests) >= 1) params.set('guests', searchGuests)
    navigate(params.size > 0 ? `/rooms?${params}` : '/rooms')
  }

  const stays = [
    {
      title: t('ორი სტუმრისთვის', 'For two guests'),
      description: t('ნომრები ორი ცალკე საწოლით ან ორმაგი საწოლით.', 'Bright twin and double rooms ideal for couples or friends.'),
      to: '/rooms?room_type=twin&guests=2',
    },
    {
      title: t('ოჯახთან ერთად', 'Family getaways'),
      description: t('საოჯახო ნომრები ოთხი ან მეტი სტუმრისთვის.', 'Spacious family rooms for four or more guests.'),
      to: '/rooms?room_type=family&guests=4',
    },
    {
      title: t('რამდენიმე დღით დასვენება', 'Search by dates'),
      description: t('შეარჩიე მოგზაურობის დღეები და ნახე, რომელი ნომრებია თავისუფალი.', 'Pick your travel dates and see available rooms instantly.'),
      to: '/rooms',
    },
  ]

  const bookingSteps = [
    {
      title: t('შეარჩიე ნომერი', 'Choose a room'),
      description: t('შეადარე ფოტოები, შეფასებები, ღამის ფასი და კეთილმოწყობა.', 'Compare photos, verified ratings, nightly prices, and amenities.'),
    },
    {
      title: t('მონიშნე თარიღები', 'Pick your dates'),
      description: t('კალენდარში აირჩიე შესვლისა და გასვლის დღეები და ნახე სავარაუდო ჯამი.', 'Select check-in and check-out on the live calendar and review the exact total.'),
    },
    {
      title: t('გაგზავნე მოთხოვნა', 'Send your request'),
      description: t('სასტუმროს პასუხს პროფილში, „ჩემს ჯავშნებში“ ნახავ.', 'Track owner confirmation anytime inside Profile → My Bookings.'),
    },
  ]

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    getJson<City[]>('/api/cities/', signal)
      .then((data) => { if (!signal.aborted) setCities(data) })
      .catch(() => { /* სასტუმროების სრული სიის ბმული ხელმისაწვდომია. */ })

    getJson<Room[]>('/api/rooms/?is_featured=true', signal)
      .then((data) => { if (!signal.aborted) setRooms(data.slice(0, 3)) })
      .catch(() => { if (!signal.aborted) setRoomsError(true) })

    return () => controller.abort()
  }, [])

  const cityDescriptions = locale === 'en' ? cityDescriptionsEn : cityDescriptionsKa
  const destinations = [
    ...preferredCities.flatMap((name) => cities.find((city) => city.name === name) ?? []),
    ...cities.filter((city) => !preferredCities.includes(city.name)),
  ].slice(0, 6)

  return (
    <main className="bg-canvas">
      <section aria-labelledby="home-title" className={`${pageWidth} pb-9 pt-5 sm:pb-12 sm:pt-8`}>
        <div className="relative isolate flex min-h-96 items-end overflow-hidden rounded-2xl bg-[#21372d] sm:min-h-112">
          <img src={heroPhoto} alt="" fetchPriority="high" width="1536" height="1024"
            className="absolute inset-0 -z-20 size-full object-cover object-[center_57%]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#10251df5,#10251d75_65%,#10251d35)] sm:bg-[linear-gradient(90deg,#10251deb,#10251d8c_65%,#10251d24)]" />
          <div className="space-y-4 p-6 text-white sm:p-10 lg:p-14">
            <h1 id="home-title" className="max-w-2xl text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[1.1] tracking-tight">
              {t('სად გინდა დარჩე?', 'Where would you like to stay?')}
            </h1>
            <p className="max-w-lg leading-relaxed sm:text-lg">
              {t(
                'შეარჩიე სასტუმრო საქართველოში, ნახე თავისუფალი თარიღები და გაგზავნე ჯავშნის მოთხოვნა.',
                'Discover boutique hotels across Georgia, check live availability calendars, and send booking requests directly.',
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/hotels" className="d-button d-secondary focus-visible:outline-white">
                {t('სასტუმროების ძებნა', 'Browse hotels')} <span aria-hidden="true">→</span>
              </Link>
              <Link to="/rooms" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20">
                {t('ნომრები თარიღებით', 'Search rooms by dates')}
              </Link>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleQuickSearch}
          aria-label={t('ნომრების სწრაფი ძებნა', 'Quick room search')}
          className="relative z-10 mx-auto -mt-6 max-w-5xl rounded-2xl border border-surface-border bg-surface p-4 shadow-md sm:-mt-8 sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_0.7fr_auto] lg:items-end">
            <label className="space-y-1 text-sm font-medium">
              <span>{t('ქალაქი', 'City')}</span>
              <select
                name="city"
                value={searchCity}
                onChange={(event) => setSearchCity(event.target.value)}
                className="d-control font-normal"
              >
                <option value="">{t('ყველა ქალაქი', 'All cities')}</option>
                {cities.map((city) => (
                  <option key={city.id} value={String(city.id)}>{cityName(city.name)}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium">
              <span>{t('შესვლა', 'Check-in')}</span>
              <input
                name="check_in"
                type="date"
                min={today}
                value={searchCheckIn}
                onChange={(event) => {
                  setSearchCheckIn(event.target.value)
                  setSearchError('')
                }}
                className="d-control font-normal"
              />
            </label>
            <label className="space-y-1 text-sm font-medium">
              <span>{t('გასვლა', 'Check-out')}</span>
              <input
                name="check_out"
                type="date"
                min={searchCheckIn || today}
                value={searchCheckOut}
                onChange={(event) => {
                  setSearchCheckOut(event.target.value)
                  setSearchError('')
                }}
                className="d-control font-normal"
              />
            </label>
            <label className="space-y-1 text-sm font-medium">
              <span>{t('სტუმრები', 'Guests')}</span>
              <input
                name="guests"
                type="number"
                min="1"
                max="12"
                value={searchGuests}
                onChange={(event) => setSearchGuests(event.target.value)}
                className="d-control font-normal"
              />
            </label>
            <button type="submit" className="d-button w-full sm:col-span-2 lg:col-span-1 lg:px-6">
              {t('ძებნა', 'Search')}
            </button>
          </div>
          {searchError && <p role="alert" className="mt-2.5 text-sm text-red-700">{searchError}</p>}
        </form>
      </section>

      <section aria-labelledby="destinations-title" className={`${pageWidth} space-y-5 pb-10 sm:pb-14`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-stone-200 pt-6">
          <h2 id="destinations-title" className="text-2xl font-semibold sm:text-3xl">
            {t('სად წავიდეთ?', 'Popular destinations')}
          </h2>
          <Link to="/hotels" className={`${textLink} text-sm`}>
            {t('სასტუმროები ყველა ქალაქში', 'Hotels in all cities')} <span aria-hidden="true">→</span>
          </Link>
        </div>
        {destinations.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((city) => {
              const cover = city.cover_photo ?? null
              return (
                <li key={city.id}>
                  <Link to={`/hotels?${new URLSearchParams({ city: String(city.id) })}`}
                    className="group flex h-full flex-col overflow-hidden rounded-lg border border-surface-border bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
                    {cover && (
                      <div className="overflow-hidden">
                        <img src={cover} alt="" loading="lazy"
                          className="aspect-2/1 w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                      </div>
                    )}
                    <div className="flex flex-1 items-start justify-between gap-3 p-4 sm:p-5">
                      <div>
                        <h3 className="text-lg font-semibold">{cityName(city.name)}</h3>
                        {city.hotels_count !== undefined && city.hotels_count > 0 && (
                          <p className="mt-0.5 text-xs font-medium text-brand">
                            {city.hotels_count} {t('სასტუმრო', city.hotels_count === 1 ? 'hotel' : 'hotels')}
                          </p>
                        )}
                        {cityDescriptions[city.name] && (
                          <p className="mt-1 text-sm leading-relaxed text-stone-600">{cityDescriptions[city.name]}</p>
                        )}
                      </div>
                      <span aria-hidden="true" className="text-lg text-brand">↗</span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="stays-title" className="border-y border-surface-border bg-soft">
        <div className={`${pageWidth} py-8 sm:py-11`}>
          <h2 id="stays-title" className="text-2xl font-semibold sm:text-3xl">
            {t('შეარჩიე ნომერი მოგზაურობისთვის', 'Find a stay that fits your trip')}
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {stays.map((stay) => (
              <li key={stay.title}>
                <Link to={stay.to}
                  className="group block h-full rounded-lg border border-surface-border bg-surface p-4 hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-5">
                  <h3 className="flex items-start justify-between gap-2 font-semibold">
                    {stay.title} <span aria-hidden="true" className="text-brand">↗</span>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{stay.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="featured-title" className={`${pageWidth} space-y-5 py-9 sm:py-12`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="featured-title" className="text-2xl font-semibold sm:text-3xl">
            {t('გამორჩეული ნომრები', 'Featured rooms')}
          </h2>
          <Link to="/rooms?is_featured=true" className={`${textLink} text-sm`}>
            {t('ყველა გამორჩეული ნომერი', 'All featured rooms')}
          </Link>
        </div>

        {roomsError && <p role="alert">{t('გამორჩეული ნომრების ჩატვირთვა ვერ მოხერხდა.', 'Failed to load featured rooms.')}</p>}
        {!roomsError && rooms === null && (
          <CardGridSkeleton
            count={3}
            label={t('ნომრები იტვირთება…', 'Loading rooms…')}
            columnsClass="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          />
        )}
        {rooms?.length === 0 && <p>{t('გამორჩეული ნომრები ჯერ არ არის.', 'No featured rooms yet.')}</p>}

        {rooms && rooms.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => <RoomCard key={room.id} room={room} />)}
          </div>
        )}
      </section>

      <section aria-labelledby="booking-guide" className="border-y border-surface-border bg-surface">
        <div className={`${pageWidth} py-8 sm:py-11`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="booking-guide" className="text-2xl font-semibold sm:text-3xl">
              {t('როგორ დავჯავშნო?', 'How booking works')}
            </h2>
            <Link to="/help" className={`${textLink} text-sm`}>{t('ხშირი კითხვები', 'FAQ')}</Link>
          </div>
          <ol className="mt-4 grid gap-5 sm:grid-cols-3">
            {bookingSteps.map((step, index) => (
              <li key={step.title} className="flex gap-3 border-t border-surface-border pt-4">
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-soft text-sm font-semibold text-brand">{index + 1}</span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="host-title" className={`${pageWidth} py-9 sm:py-12`}>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#1c352a] p-5 text-white sm:p-8">
          <div>
            <h2 id="host-title" className="text-2xl font-semibold">{t('გაქვს სასტუმრო?', 'Own a hotel or guesthouse?')}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85">
              {t(
                'დაამატე სასტუმრო და ნომრები. ფოტოებს, შემოსულ ჯავშნებსა და ანალიტიკას პროფილიდან მართავ.',
                'List your property and rooms. Manage photos, incoming booking requests, and revenue analytics directly from your profile.',
              )}
            </p>
          </div>
          <Link to="/profile?tab=hotels" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-[#1c352a] hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {t('ჩემი სასტუმროები', 'My hotels')} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  )
}
