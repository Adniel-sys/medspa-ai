'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChevronLeft, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { BookingState } from './BookingWizard'
import { formatPhDate, formatPhTime } from '@/lib/utils/datetime'

const clientSchema = z.object({
  full_name: z.string().min(2, 'Please enter your full name'),
  phone: z
    .string()
    .regex(/^(09|\+639)\d{9}$/, 'Enter a valid PH mobile number (e.g. 09171234567)'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  notes: z.string().max(300).optional(),
})

type ClientData = z.infer<typeof clientSchema>

interface Props {
  business: { id: string; name: string }
  booking: BookingState
  onSuccess: (client: { full_name: string; phone: string; email: string; notes: string }, appointmentId: string) => void
  onBack: () => void
}

export default function ClientInfoForm({ business, booking, onSuccess, onBack }: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<ClientData>({
    resolver: zodResolver(clientSchema),
  })

  async function onSubmit(data: ClientData) {
    setSubmitting(true)
    setServerError(null)

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_id: business.id,
          service_id: booking.service!.id,
          scheduled_at: booking.scheduledAt!,
          client: data,
        }),
      })

      const result = await res.json()

      if (!res.ok) {
        const msg = result.error || 'Something went wrong. Please try again.'
        setServerError(msg)
        toast.error(msg)
        return
      }

      onSuccess(
        { full_name: data.full_name, phone: data.phone, email: data.email || '', notes: data.notes || '' },
        result.appointment_id
      )
    } catch {
      const msg = 'Network error. Please check your connection.'
      setServerError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Your Information</h2>
          <p className="text-sm text-slate-500">We'll send your confirmation via SMS.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onBack} className="text-slate-500" disabled={submitting}>
          <ChevronLeft size={16} /> Back
        </Button>
      </div>

      {/* Booking summary */}
      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-5 text-sm">
        <p className="font-semibold text-teal-800">{booking.service!.name}</p>
        <p className="text-teal-600 mt-0.5">
          {booking.date && formatPhDate(booking.date + 'T00:00:00')} · {booking.time}
        </p>
        <p className="text-teal-500 text-xs mt-0.5">{booking.service!.duration_minutes} min · ₱{booking.service!.price.toLocaleString()}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Full Name *</Label>
          <Input id="full_name" placeholder="Maria Santos" {...register('full_name')} />
          {errors.full_name && <p className="text-xs text-red-500">{errors.full_name.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Mobile Number *</Label>
          <Input id="phone" placeholder="09171234567" {...register('phone')} />
          {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
          <p className="text-xs text-slate-400">Your confirmation and reminders will be sent here.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email <span className="text-slate-400">(optional)</span></Label>
          <Input id="email" type="email" placeholder="maria@email.com" {...register('email')} />
          {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notes">Special Notes <span className="text-slate-400">(optional)</span></Label>
          <textarea
            id="notes"
            placeholder="Allergies, preferences, anything we should know..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none h-20"
            {...register('notes')}
          />
        </div>

        {serverError && (
          <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-teal-600 hover:bg-teal-700 h-11"
          disabled={submitting}
        >
          {submitting ? 'Confirming your appointment...' : serverError ? 'Try Again' : 'Confirm Appointment'}
        </Button>
      </form>
    </div>
  )
}
