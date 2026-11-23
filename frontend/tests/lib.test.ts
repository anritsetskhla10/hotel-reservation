import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { buildAuthPath, getRoomReturnPath } from '../src/lib/authNavigation.ts'
import { displayBookingDate, todayInTbilisi } from '../src/lib/bookingDates.ts'
import { calculateTotal, countNights } from '../src/lib/bookingPricing.ts'

describe('bookingPricing', () => {
  it('counts positive nights accurately across month boundaries', () => {
    assert.equal(countNights({ check_in: '2026-07-30', check_out: '2026-08-02' }), 3)
    assert.equal(countNights({ check_in: '2026-07-10', check_out: '2026-07-10' }), 0)
    assert.equal(countNights({ check_in: '2026-07-12', check_out: '2026-07-10' }), 0)
    assert.equal(countNights({ check_in: '', check_out: '2026-07-10' }), 0)
  })

  it('calculates exact decimal totals without floating-point drift', () => {
    assert.equal(calculateTotal('19.99', 3), '59.97')
    assert.equal(calculateTotal('180.00', 5), '900.00')
    assert.equal(calculateTotal('125.5', 2), '251.00')
  })
})

describe('authNavigation', () => {
  it('allows only safe room return paths', () => {
    assert.equal(getRoomReturnPath('/rooms/15'), '/rooms/15')
    assert.equal(
      getRoomReturnPath('/rooms/15?check_in=2026-08-01&check_out=2026-08-03'),
      '/rooms/15?check_in=2026-08-01&check_out=2026-08-03',
    )
    assert.equal(getRoomReturnPath('/rooms/0'), null)
    assert.equal(getRoomReturnPath('https://evil.example/rooms/1'), null)
    assert.equal(getRoomReturnPath('//evil.example/rooms/1'), null)
    assert.equal(getRoomReturnPath('/profile'), null)
  })

  it('builds auth URLs with encoded next param', () => {
    assert.equal(buildAuthPath('/login', null), '/login')
    assert.equal(
      buildAuthPath('/register', '/rooms/4?check_in=2026-08-01'),
      '/register?next=%2Frooms%2F4%3Fcheck_in%3D2026-08-01',
    )
  })
})

describe('bookingDates', () => {
  it('formats Tbilisi local date as ISO YYYY-MM-DD', () => {
    assert.match(todayInTbilisi(), /^\d{4}-\d{2}-\d{2}$/)
  })

  it('returns original string on invalid date input', () => {
    assert.equal(displayBookingDate('invalid-date'), 'invalid-date')
    assert.notEqual(displayBookingDate('2026-07-15'), '')
  })
})
