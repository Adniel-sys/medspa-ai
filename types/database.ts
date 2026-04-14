export type Role = 'admin' | 'staff'
export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
export type VisitType = 'prenatal' | 'followup' | 'emergency' | 'postpartum'
export type RiskLevel = 'high' | 'medium' | 'low'
export type NotificationType =
  | 'confirmation'
  | 'reminder_24h'
  | 'reminder_1h'
  | 'followup'
  | 'cancellation'
  | 'waitlist_offer'
export type NotificationChannel = 'email' | 'sms'
export type WaitlistStatus = 'waiting' | 'offered' | 'booked' | 'expired'
export type AssignedBy = 'ai' | 'manual' | 'fallback'

export interface Business {
  id: string
  name: string
  slug: string
  phone: string | null
  address: string | null
  timezone: string
  logo_url: string | null
  owner_id: string
  created_at: string
}

export interface Staff {
  id: string
  business_id: string
  user_id: string | null
  full_name: string
  email: string | null
  phone: string | null
  role: Role
  color_hex: string
  is_active: boolean
  created_at: string
}

export interface StaffAvailability {
  id: string
  staff_id: string
  day_of_week: number // 0=Sunday
  start_time: string  // HH:MM
  end_time: string
  is_available: boolean
}

export interface Service {
  id: string
  business_id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  room_type_required: string
  is_active: boolean
}

export interface Room {
  id: string
  business_id: string
  name: string
  room_type: string
  capacity: number
  is_active: boolean
}

export interface Client {
  id: string
  business_id: string
  full_name: string
  email: string | null
  phone: string
  notes: string | null
  visit_count: number
  last_visit_at: string | null
  created_at: string
}

export interface Appointment {
  id: string
  business_id: string
  client_id: string
  service_id: string
  staff_id: string | null
  room_id: string | null
  status: AppointmentStatus
  scheduled_at: string
  ends_at: string
  notes: string | null
  assigned_by: AssignedBy | null
  ai_assignment_reason: string | null
  cancellation_reason: string | null
  created_at: string
  updated_at: string
  // joined
  client?: Client
  service?: Service
  staff?: Staff
  room?: Room
}

export interface Waitlist {
  id: string
  business_id: string
  client_id: string
  service_id: string
  preferred_date: string
  preferred_time_start: string | null
  preferred_time_end: string | null
  status: WaitlistStatus
  notified_at: string | null
  created_at: string
  client?: Client
  service?: Service
}

export interface NotificationLog {
  id: string
  appointment_id: string
  type: NotificationType
  channel: NotificationChannel
  recipient: string
  status: 'sent' | 'failed' | 'pending'
  provider_response: Record<string, unknown> | null
  sent_at: string | null
}
