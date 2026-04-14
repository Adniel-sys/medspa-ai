'use client'

import { BookingState } from './BookingWizard'
import { formatPhDate } from '@/lib/utils/datetime'
import { CheckCircle2, MessageSquare, Clock, Calendar } from 'lucide-react'

interface Props {
  business: { id: string; name: string; slug: string }
  booking: BookingState
  appointmentId: string | null
}

export default function BookingConfirmation({ business, booking, appointmentId }: Props) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-teal-100">
        <CheckCircle2 className="h-9 w-9 text-teal-600" />
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mb-1">Booking Received!</h2>
      <p className="text-slate-500 text-sm mb-6">
        We've received your booking at <strong>{business.name}</strong>. You'll get a confirmation once your appointment is approved.
      </p>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 text-left space-y-4 mb-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 h-8 w-8 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
            <Calendar size={16} className="text-teal-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Appointment</p>
            <p className="font-semibold text-slate-800">{booking.service!.name}</p>
            <p className="text-sm text-slate-500">
              {booking.date && formatPhDate(booking.date + 'T00:00:00')} · {booking.time}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="mt-0.5 h-8 w-8 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
            <Clock size={16} className="text-purple-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Duration</p>
            <p className="font-semibold text-slate-800">{booking.service!.duration_minutes} minutes</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="mt-0.5 h-8 w-8 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
            <MessageSquare size={16} className="text-green-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Reminders</p>
            <p className="font-semibold text-slate-800">SMS reminders scheduled</p>
            <p className="text-sm text-slate-500">24 hours and 1 hour before your appointment</p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700 mb-6 text-left">
        <strong>Need to reschedule?</strong> Please contact us at least 24 hours in advance.
      </div>

      <button
        onClick={() => { window.location.href = `/book/${business.slug}` }}
        className="flex items-center justify-center w-full h-10 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
      >
        Book Another Appointment
      </button>
    </div>
  )
}
