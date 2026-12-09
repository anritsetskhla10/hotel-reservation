export type AuthUser = {
  id: number
  username: string
  first_name: string
  last_name: string
  email: string
  phone: string
}

export type Amenity = {
  id: number
  slug: string
  name: string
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
  name_en?: string
  description: string
  description_en?: string
  address: string
  address_en?: string
  latitude?: string | null
  longitude?: string | null
  photo: string | null
  city: City
  amenities: Amenity[]
  average_rating: number | null
  reviews_count: number
}

export type RoomType = 'single' | 'double' | 'twin' | 'triple' | 'family' | 'deluxe' | 'other'

export type Room = {
  id: number
  hotel: number
  hotel_name: string
  hotel_name_en?: string
  city: City
  amenities: Amenity[]
  room_number: string
  name: string
  name_en?: string
  room_type: RoomType
  room_type_display: string
  description: string
  description_en?: string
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

export type Review = {
  id: number
  booking: number
  hotel: number
  author_name: string
  rating: number
  comment: string
  created_at: string
}

export type Booking = {
  id: number
  hotel?: number
  hotel_name: string
  hotel_name_en?: string
  hotel_photo: string | null
  city: City
  room_name: string
  room_name_en?: string
  room_photo: string | null
  contact_name: string
  contact_phone: string
  check_in: string
  check_out: string
  price_per_night: string
  total_price: string
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled'
  status_display: string
  has_review?: boolean
  review_rating?: number | null
}

export type OwnerAnalytics = {
  total_bookings: number
  confirmed_count: number
  pending_count: number
  rejected_count: number
  cancelled_count: number
  total_revenue: string
  upcoming_revenue: string
  approval_rate: number | null
  average_rating: number | null
  reviews_count: number
  monthly: {
    month: string
    bookings_count: number
    revenue: string
  }[]
  top_hotels: {
    id: number
    name: string
    name_en?: string
    confirmed_count: number
    revenue: string
    average_rating: number | null
    reviews_count: number
  }[]
}
