export type AuthUser = {
  id: number
  username: string
  first_name: string
  last_name: string
  email: string
  phone: string
}

export type City = {
  id: number
  name: string
  hotels_count?: number
  cover_photo?: string | null
}

export type PaginatedResponse<T> = {
  count: number
  page: number
  total_pages: number
  next: string | null
  previous: string | null
  results: T[]
}

export type Hotel = {
  id: number
  name: string
  description: string
  address: string
  photo: string | null
  city: City
}

export type RoomType = 'single' | 'double' | 'twin' | 'triple' | 'family' | 'deluxe' | 'other'

export type Room = {
  id: number
  hotel: number
  hotel_name: string
  city: City
  room_number: string
  name: string
  room_type: RoomType
  room_type_display: string
  description: string
  price_per_night: string
  capacity: number
  photo: string | null
  is_featured: boolean
}

export type GalleryPhoto = {
  id: number
  image: string
  caption: string
}

export type HotelDetail = Hotel & { gallery: GalleryPhoto[] }
export type RoomDetail = Room & { gallery: GalleryPhoto[] }

export type Booking = {
  id: number
  hotel?: number
  hotel_name: string
  hotel_photo: string | null
  city: City
  room_name: string
  room_photo: string | null
  contact_name: string
  contact_phone: string
  check_in: string
  check_out: string
  price_per_night: string
  total_price: string
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled'
  status_display: string
}
