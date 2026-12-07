import type { Booking, RoomType } from '../types/api'

export const cityNamesEn: Record<string, string> = {
  თბილისი: 'Tbilisi',
  ბათუმი: 'Batumi',
  ქუთაისი: 'Kutaisi',
  ყაზბეგი: 'Kazbegi',
  სიღნაღი: 'Sighnaghi',
  თელავი: 'Telavi',
  ბორჯომი: 'Borjomi',
  ბაკურიანი: 'Bakuriani',
  მესტია: 'Mestia',
  გუდაური: 'Gudauri',
}

export const amenityNamesEn: Record<string, string> = {
  wifi: 'Wi-Fi',
  parking: 'Free parking',
  breakfast: 'Breakfast',
  ac: 'Air conditioning',
  balcony: 'Balcony',
  pool: 'Pool',
  pets: 'Pet-friendly',
  'scenic-view': 'Scenic view',
}

export const roomTypeNamesEn: Record<RoomType, string> = {
  single: 'Single',
  double: 'Double (1 large bed)',
  twin: 'Twin (2 single beds)',
  triple: 'Triple',
  family: 'Family',
  deluxe: 'Deluxe',
  other: 'Other',
}

export const roomTypeNamesKa: Record<RoomType, string> = {
  single: 'ერთადგილიანი',
  double: 'ორადგილიანი ორმაგი საწოლით',
  twin: 'ორადგილიანი ცალკე საწოლებით',
  triple: 'სამადგილიანი',
  family: 'საოჯახო',
  deluxe: 'დელუქსი',
  other: 'სხვა',
}

export const bookingStatusNamesEn: Record<Booking['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

export const hotelStatusNamesEn: Record<'pending' | 'published', string> = {
  pending: 'Pending review',
  published: 'Published',
}
