import { expect, test, type Page } from '@playwright/test'
import type { Amenity, Booking, City, HotelDetail, RoomDetail } from '../src/types/api'

function isoDaysFromToday(offsetDays: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

const cities: City[] = [
  { id: 1, name: 'თბილისი', hotels_count: 2, cover_photo: null },
  { id: 2, name: 'ბათუმი', hotels_count: 1, cover_photo: null },
  { id: 3, name: 'ყაზბეგი', hotels_count: 1, cover_photo: null },
]

const amenities: Amenity[] = [
  { id: 1, slug: 'wifi', name: 'Wi-Fi' },
  { id: 2, slug: 'breakfast', name: 'საუზმე' },
  { id: 3, slug: 'pool', name: 'აუზი' },
]

const hotels: HotelDetail[] = [
  {
    id: 1,
    name: 'სოლოლაკის ეზო',
    name_en: 'Sololaki Courtyard',
    city: cities[0],
    address: 'ლადო ასათიანის ქ. 18',
    address_en: '18 Lado Asatiani St',
    description: 'მყუდრო ბუტიკური სასტუმრო ძველ თბილისში.',
    description_en: 'Cozy boutique hotel in Old Tbilisi.',
    latitude: '41.690812',
    longitude: '44.800715',
    photo: '/favicon.svg',
    average_rating: 4.8,
    reviews_count: 12,
    amenities: [amenities[0], amenities[1]],
    gallery: [{ id: 1, image: '/favicon.svg', caption: 'შიდა ეზო' }],
  },
  {
    id: 2,
    name: 'ბათუმი პანორამა',
    name_en: 'Batumi Panorama',
    city: cities[1],
    address: 'ბულვარის ქ. 42',
    address_en: '42 Boulevard St',
    description: 'ზღვისპირა ნომრები შავი ზღვის ხედით.',
    description_en: 'Seaside rooms overlooking the Black Sea.',
    latitude: '41.651840',
    longitude: '41.636890',
    photo: null,
    average_rating: 4.9,
    reviews_count: 24,
    amenities: [amenities[0], amenities[2]],
    gallery: [],
  },
]

const rooms: RoomDetail[] = [
  {
    id: 10,
    hotel: 1,
    hotel_name: 'სოლოლაკის ეზო',
    city: cities[0],
    amenities: [amenities[0], amenities[1]],
    room_number: '201',
    name: 'დელუქს აივნიანი ნომერი',
    room_type: 'deluxe',
    room_type_display: 'დელუქსი',
    description: 'ფართო ნომერი ხის აივნითა და ქალაქის ხედით.',
    photo: null,
    capacity: 2,
    price_per_night: '200.00',
    is_featured: true,
    gallery: [],
  },
  {
    id: 11,
    hotel: 2,
    hotel_name: 'ბათუმი პანორამა',
    city: cities[1],
    amenities: [amenities[0], amenities[2]],
    room_number: '504',
    name: 'ზღვის ხედის ლუქსი',
    room_type: 'double',
    room_type_display: 'ორადგილიანი ორმაგი საწოლით',
    description: 'პანორამული აივანი ბულვარზე.',
    photo: null,
    capacity: 2,
    price_per_night: '240.00',
    is_featured: true,
    gallery: [],
  },
]

const guestUser = {
  id: 7,
  username: 'demo_guest',
  first_name: 'ნინო',
  last_name: 'ბერიძე',
  email: 'nino@example.com',
  phone: '+995599112233',
}

type MockState = {
  signedIn: boolean
  favoriteIds: number[]
  ownedHotels: { id: number; name: string }[]
  bookings: Booking[]
  incoming: Booking[]
}

async function setupApiMocks(page: Page, initial?: Partial<MockState>) {
  const today = isoDaysFromToday(0)
  const upcomingIn = isoDaysFromToday(10)
  const upcomingOut = isoDaysFromToday(13)
  const pastIn = isoDaysFromToday(-10)
  const pastOut = isoDaysFromToday(-7)

  const state: MockState = {
    signedIn: initial?.signedIn ?? false,
    favoriteIds: initial?.favoriteIds ?? [],
    ownedHotels: initial?.ownedHotels ?? [],
    bookings: initial?.bookings ?? [
      {
        id: 101,
        hotel: 1,
        hotel_name: 'სოლოლაკის ეზო',
        hotel_photo: null,
        city: cities[0],
        room_name: 'დელუქს აივნიანი ნომერი',
        room_photo: null,
        contact_name: 'ნინო ბერიძე',
        contact_phone: '+995599112233',
        check_in: upcomingIn,
        check_out: upcomingOut,
        price_per_night: '200.00',
        total_price: '600.00',
        status: 'confirmed',
        status_display: 'დადასტურებული',
        has_review: false,
        review_rating: null,
      },
      {
        id: 102,
        hotel: 2,
        hotel_name: 'ბათუმი პანორამა',
        hotel_photo: null,
        city: cities[1],
        room_name: 'ზღვის ხედის ლუქსი',
        room_photo: null,
        contact_name: 'ნინო ბერიძე',
        contact_phone: '+995599112233',
        check_in: pastIn,
        check_out: pastOut,
        price_per_night: '240.00',
        total_price: '720.00',
        status: 'confirmed',
        status_display: 'დადასტურებული',
        has_review: false,
        review_rating: null,
      },
    ],
    incoming: initial?.incoming ?? [
      {
        id: 201,
        hotel: 1,
        hotel_name: 'სოლოლაკის ეზო',
        hotel_photo: null,
        city: cities[0],
        room_name: 'დელუქს აივნიანი ნომერი',
        room_photo: null,
        contact_name: 'გიორგი მაისურაძე',
        contact_phone: '+995577001122',
        check_in: upcomingIn,
        check_out: upcomingOut,
        price_per_night: '200.00',
        total_price: '600.00',
        status: 'pending',
        status_display: 'მოლოდინში',
        has_review: false,
        review_rating: null,
      },
    ],
  }

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const method = request.method()

    const json = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(data),
      })

    if (path === '/api/auth/csrf/') {
      return json({ csrfToken: 'test-csrf-token' })
    }

    if (path === '/api/auth/me/') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      return json(guestUser)
    }

    if (path === '/api/auth/login/' && method === 'POST') {
      state.signedIn = true
      return json(guestUser)
    }

    if (path === '/api/auth/logout/' && method === 'POST') {
      state.signedIn = false
      return json({ detail: 'Logged out' })
    }

    if (path === '/api/cities/') {
      return json(cities)
    }

    if (path === '/api/amenities/') {
      return json(amenities)
    }

    if (path === '/api/favorites/' && method === 'GET') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      return json(hotels.filter((hotel) => state.favoriteIds.includes(hotel.id)))
    }

    const favMatch = path.match(/^\/api\/favorites\/(\d+)\/$/)
    if (favMatch) {
      const hotelId = Number(favMatch[1])
      if (method === 'POST') {
        if (!state.favoriteIds.includes(hotelId)) state.favoriteIds.push(hotelId)
        return json({ hotel: hotelId, is_favorite: true }, 201)
      }
      if (method === 'DELETE') {
        state.favoriteIds = state.favoriteIds.filter((id) => id !== hotelId)
        return route.fulfill({ status: 204 })
      }
    }

    if (path === '/api/hotels/' && method === 'GET') {
      let filtered = [...hotels]
      const cityParam = url.searchParams.get('city')
      const amenitiesParam = url.searchParams.get('amenities')
      const sortParam = url.searchParams.get('sort')
      if (cityParam) filtered = filtered.filter((hotel) => String(hotel.city.id) === cityParam)
      if (amenitiesParam) {
        const slugs = amenitiesParam.split(',').filter(Boolean)
        filtered = filtered.filter((hotel) =>
          slugs.every((slug) => hotel.amenities.some((a) => a.slug === slug)),
        )
      }
      if (sortParam === 'rating_desc') {
        filtered.sort((a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0))
      }
      if (!url.searchParams.has('page')) {
        return json(filtered)
      }
      return json({ count: filtered.length, page: 1, total_pages: 1, next: null, previous: null, results: filtered })
    }

    const hotelDetailMatch = path.match(/^\/api\/hotels\/(\d+)\/$/)
    if (hotelDetailMatch && method === 'GET') {
      const hotel = hotels.find((h) => h.id === Number(hotelDetailMatch[1]))
      return hotel ? json(hotel) : json({ detail: 'Not found' }, 404)
    }

    const hotelReviewsMatch = path.match(/^\/api\/hotels\/(\d+)\/reviews\/$/)
    if (hotelReviewsMatch && method === 'GET') {
      return json([])
    }

    if (path === '/api/rooms/' && method === 'GET') {
      if (url.searchParams.has('page')) {
        return json({ count: rooms.length, page: 1, total_pages: 1, next: null, previous: null, results: rooms })
      }
      return json(rooms)
    }

    const roomDetailMatch = path.match(/^\/api\/rooms\/(\d+)\/$/)
    if (roomDetailMatch && method === 'GET') {
      const room = rooms.find((r) => r.id === Number(roomDetailMatch[1]))
      return room ? json(room) : json({ detail: 'Not found' }, 404)
    }

    const roomAvailabilityMatch = path.match(/^\/api\/rooms\/(\d+)\/availability\/$/)
    if (roomAvailabilityMatch && method === 'GET') {
      return json({ today, booked_dates: [] })
    }

    if (path === '/api/bookings/' && method === 'GET') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      return json(state.bookings)
    }

    if (path === '/api/bookings/' && method === 'POST') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      const payload = request.postDataJSON() as {
        room: number
        contact_name: string
        contact_phone: string
        check_in: string
        check_out: string
      }
      const created: Booking = {
        id: 555,
        hotel: 1,
        hotel_name: 'სოლოლაკის ეზო',
        hotel_photo: null,
        city: cities[0],
        room_name: 'დელუქს აივნიანი ნომერი',
        room_photo: null,
        contact_name: payload.contact_name,
        contact_phone: payload.contact_phone,
        check_in: payload.check_in,
        check_out: payload.check_out,
        price_per_night: '200.00',
        total_price: '400.00',
        status: 'pending',
        status_display: 'მოლოდინში',
        has_review: false,
        review_rating: null,
      }
      state.bookings.unshift(created)
      return json(created, 201)
    }

    const cancelMatch = path.match(/^\/api\/bookings\/(\d+)\/cancel\/$/)
    if (cancelMatch && method === 'POST') {
      const bookingId = Number(cancelMatch[1])
      const target = state.bookings.find((b) => b.id === bookingId)
      if (!target) return json({ detail: 'Not found' }, 404)
      target.status = 'cancelled'
      target.status_display = 'გაუქმებული'
      return json(target)
    }

    const reviewMatch = path.match(/^\/api\/bookings\/(\d+)\/review\/$/)
    if (reviewMatch && method === 'POST') {
      const bookingId = Number(reviewMatch[1])
      const payload = request.postDataJSON() as { rating: number; comment: string }
      const target = state.bookings.find((b) => b.id === bookingId)
      if (!target) return json({ detail: 'Not found' }, 404)
      target.has_review = true
      target.review_rating = payload.rating
      return json({
        id: 901,
        booking: bookingId,
        hotel: target.hotel ?? 1,
        author_name: 'ნინო ბ.',
        rating: payload.rating,
        comment: payload.comment,
        created_at: new Date().toISOString(),
      }, 201)
    }

    if (path === '/api/bookings/incoming/' && method === 'GET') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      const statusParam = url.searchParams.get('status')
      const filtered = statusParam
        ? state.incoming.filter((b) => b.status === statusParam)
        : state.incoming
      return json(filtered)
    }

    const confirmMatch = path.match(/^\/api\/bookings\/(\d+)\/confirm\/$/)
    if (confirmMatch && method === 'POST') {
      const bookingId = Number(confirmMatch[1])
      const target = state.incoming.find((b) => b.id === bookingId)
      if (!target) return json({ detail: 'Not found' }, 404)
      target.status = 'confirmed'
      target.status_display = 'დადასტურებული'
      return json(target)
    }

    if (path === '/api/bookings/analytics/' && method === 'GET') {
      if (!state.signedIn) return json({ detail: 'Not authenticated' }, 401)
      return json({
        total_revenue: '4820.00',
        upcoming_revenue: '1240.00',
        total_bookings: 18,
        confirmed_count: 14,
        pending_count: 2,
        cancelled_count: 1,
        rejected_count: 1,
        approval_rate: 93.3,
        average_rating: 4.8,
        reviews_count: 12,
        monthly: [
          { month: '2026-04', revenue: '2200.00', bookings_count: 6 },
          { month: '2026-05', revenue: '2620.00', bookings_count: 8 },
        ],
        top_hotels: [
          {
            id: 1,
            name: 'სოლოლაკის ეზო',
            confirmed_count: 14,
            revenue: '4820.00',
            average_rating: 4.8,
            reviews_count: 12,
          },
        ],
      })
    }

    if (path === '/api/my/hotels/' && method === 'GET') {
      return json(state.ownedHotels)
    }

    return json({ detail: `Unhandled mock route: ${method} ${path}` }, 404)
  })
}

test('switches language between KA and EN with persistence and renders enriched info pages', async ({ page }) => {
  await setupApiMocks(page)
  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('lang', 'ka')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('სად გინდა დარჩე?')

  // Dark თემაზე გადართვა და reload-ზე შენახვა
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
  await page.getByRole('button', { name: 'მუქ თემაზე გადართვა' }).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.getByRole('button', { name: 'ღია თემაზე გადართვა' }).click()
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)

  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where would you like to stay?')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Hotels', exact: true }),
  ).toBeVisible()

  await page.goto('/hotels')
  await expect(page.getByRole('heading', { name: 'Sololaki Courtyard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Batumi Panorama' })).toBeVisible()

  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Discover and book stays across Georgia')
  await expect(page.getByRole('heading', { name: 'Built for travelers' })).toBeVisible()

  await page.goto('/help')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frequently Asked Questions')
  const secondQuestion = page.locator('main details summary').nth(1)
  await secondQuestion.click()
  await expect(page.locator('main details').nth(1)).toHaveAttribute('open', '')

  await page.goto('/contact')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact & Support')
  await expect(page.getByText('support@darchi.ge')).toBeVisible()
})

test('filters hotels by city, amenity, and rating, switches to map view, and uses hero quick search', async ({ page }) => {
  await setupApiMocks(page)

  // მთავარი გვერდის სწრაფი ძებნა
  const heroIn = isoDaysFromToday(15)
  const heroOut = isoDaysFromToday(18)
  await page.goto('/')
  const quickSearch = page.getByRole('form', { name: 'ნომრების სწრაფი ძებნა' })
  await quickSearch.getByLabel('ქალაქი').selectOption('1')
  await quickSearch.getByLabel('შესვლა').fill(heroIn)
  await quickSearch.getByLabel('გასვლა').fill(heroOut)
  await quickSearch.getByRole('button', { name: 'ძებნა' }).click()

  await expect(page).toHaveURL(new RegExp(`city=1`))
  await expect(page).toHaveURL(new RegExp(`check_in=${heroIn}`))
  await expect(page).toHaveURL(new RegExp(`check_out=${heroOut}`))

  await page.getByRole('link', { name: 'დეტალების ნახვა' }).first().click()
  await expect(page).toHaveURL(new RegExp(`check_in=${heroIn}`))
  await expect(page).toHaveURL(new RegExp(`check_out=${heroOut}`))
  await expect(page.getByText('600.00 ₾')).toBeVisible()

  // სასტუმროების ფილტრები და ინტერაქტიული რუკის რეჟიმი
  await page.goto('/hotels')
  await expect(page.getByRole('heading', { name: 'სოლოლაკის ეზო' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'ბათუმი პანორამა' })).toBeVisible()

  await page.getByRole('button', { name: 'რუკა', exact: true }).click()
  await expect(page.getByRole('region', { name: 'სასტუმროების ინტერაქტიული რუკა' })).toBeVisible()
  await expect(page.locator('.darchi-map-pin')).toHaveCount(2)

  await page.getByRole('button', { name: 'სია', exact: true }).click()
  await page.getByLabel('ქალაქი').selectOption('2')
  await expect(page).toHaveURL(/city=2/)
  await page.getByLabel('აუზი').click()
  await expect(page.getByLabel('აუზი')).toBeChecked()
  await expect(page).toHaveURL(/amenities=pool/)
  await page.getByLabel('დალაგება').selectOption('rating_desc')
  await expect(page).toHaveURL(/sort=rating_desc/)

  await expect(page.getByRole('heading', { name: 'ბათუმი პანორამა' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'სოლოლაკის ეზო' })).toHaveCount(0)

  // სასტუმროს დეტალურ გვერდზე Lightbox-ის გახსნა და კლავიატურით ნავიგაცია
  await page.goto('/hotels/1')
  await page.getByRole('button', { name: 'ფოტოს სრულ ეკრანზე გახსნა' }).click()
  const dialog = page.getByRole('dialog', { name: 'ფოტოს სრულეკრანიანი ხედი' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('1 / 2')
  await page.keyboard.press('ArrowRight')
  await expect(dialog).toContainText('2 / 2')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('completes full guest flow: demo sign in, favorite, book room, voucher link, cancel upcoming, and submit review', async ({ page }) => {
  await setupApiMocks(page)
  await page.goto('/login')

  await page.getByRole('button', { name: 'სტუმრის დემო' }).click()

  await expect(page).toHaveURL(/\/profile/)
  await expect(page.getByRole('heading', { name: /გამარჯობა, ნინო/ })).toBeVisible()

  await page.goto('/hotels')
  const heartButton = page.getByRole('button', { name: /რჩეულებში დამატება/ }).first()
  await heartButton.click()
  await expect(page.getByRole('button', { name: /რჩეულებიდან ამოღება/ }).first()).toHaveAttribute('aria-pressed', 'true')

  const checkIn = isoDaysFromToday(2)
  const checkOut = isoDaysFromToday(4)
  await page.goto(`/rooms/10?check_in=${checkIn}&check_out=${checkOut}`)

  await expect(page.getByText('400.00 ₾')).toBeVisible()
  await page.getByRole('button', { name: 'დაჯავშნა' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'მოთხოვნა #555 გაიგზავნა' })).toBeVisible()

  await page.goto('/profile?tab=bookings')
  const voucherLink = page.getByRole('link', { name: 'PDF ქვითარი' }).first()
  await expect(voucherLink).toHaveAttribute('href', '/api/bookings/101/voucher/?lang=ka')
  await page.getByRole('button', { name: 'ჯავშნის გაუქმება' }).click()
  await page.getByRole('button', { name: 'გაუქმების დადასტურება' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'ჯავშანი გაუქმდა' })).toBeVisible()

  await page.getByRole('button', { name: /შეფასების დატოვება/ }).click()
  await page.getByLabel('კომენტარი (არასავალდებულო)').fill('ძალიან მყუდრო სასტუმრო და სუფთა ნომერი.')
  await page.getByRole('button', { name: 'შეფასების გაგზავნა' }).click()
  await expect(page.getByText('შეფასებულია (5/5)')).toBeVisible()
})

test('completes owner flow: confirms incoming booking request and views revenue analytics', async ({ page }) => {
  await setupApiMocks(page, {
    signedIn: true,
    ownedHotels: [{ id: 1, name: 'სოლოლაკის ეზო' }],
  })
  await page.goto('/profile?tab=incoming')

  await expect(page.locator('strong', { hasText: 'გიორგი მაისურაძე' })).toBeVisible()
  await page.getByRole('button', { name: 'მოლოდინში' }).click()
  await page.getByRole('button', { name: 'დადასტურება' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'მოთხოვნა #201 — დადასტურებული.' })).toBeVisible()

  await page.getByRole('link', { name: 'ანალიტიკა' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'ანალიტიკა' })).toBeVisible()
  await expect(page.getByText('4820.00 ₾').first()).toBeVisible()
  await expect(page.getByText('93.3%')).toBeVisible()
  await expect(page.getByText('2026-05')).toBeVisible()
})
