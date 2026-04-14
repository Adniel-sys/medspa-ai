'use client'

import { useState } from 'react'
import { Service } from '@/types/database'
import ServiceSelector from './ServiceSelector'
import DateTimePicker from './DateTimePicker'
import ClientInfoForm from './ClientInfoForm'
import BookingConfirmation from './BookingConfirmation'

interface Props {
  business: { id: string; name: string; slug: string }
  services: Service[]
}

export type BookingState = {
  service: Service | null
  date: string | null        // YYYY-MM-DD
  time: string | null        // display: "2:00 PM"
  scheduledAt: string | null // ISO UTC
  client: {
    full_name: string
    phone: string
    email: string
    notes: string
  } | null
}

const STEPS = ['Service', 'Date & Time', 'Your Info', 'Confirmed']

export default function BookingWizard({ business, services }: Props) {
  const [step, setStep] = useState(0)
  const [booking, setBooking] = useState<BookingState>({
    service: null, date: null, time: null, scheduledAt: null, client: null,
  })
  const [appointmentId, setAppointmentId] = useState<string | null>(null)

  function goNext() { setStep((s) => Math.min(s + 1, 3)) }
  function goBack() { setStep((s) => Math.max(s - 1, 0)) }

  return (
    <div>
      {/* Progress steps */}
      <div className="flex items-center justify-between mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-teal-700' : 'text-slate-400'}`}>
              <div
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold
                  ${i < step ? 'bg-teal-600 text-white' :
                    i === step ? 'bg-teal-100 text-teal-700 ring-2 ring-teal-600' :
                    'bg-slate-100 text-slate-400'}`}
              >
                {i < step ? '✓' : i + 1}
              </div>
              <span className="text-xs font-medium hidden sm:block">{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-px w-8 mx-2 ${i < step ? 'bg-teal-400' : 'bg-slate-200'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      {step === 0 && (
        <ServiceSelector
          services={services}
          selected={booking.service}
          onSelect={(service) => {
            setBooking((b) => ({ ...b, service, date: null, time: null, scheduledAt: null }))
            goNext()
          }}
        />
      )}

      {step === 1 && booking.service && (
        <DateTimePicker
          businessId={business.id}
          service={booking.service}
          selectedDate={booking.date}
          selectedTime={booking.time}
          onSelect={(date, time, scheduledAt) => {
            setBooking((b) => ({ ...b, date, time, scheduledAt }))
          }}
          onNext={goNext}
          onBack={goBack}
        />
      )}

      {step === 2 && booking.service && booking.scheduledAt && (
        <ClientInfoForm
          business={business}
          booking={booking}
          onSuccess={(clientData, apptId) => {
            setBooking((b) => ({ ...b, client: clientData }))
            setAppointmentId(apptId)
            goNext()
          }}
          onBack={goBack}
        />
      )}

      {step === 3 && booking.service && booking.scheduledAt && (
        <BookingConfirmation
          business={business}
          booking={booking}
          appointmentId={appointmentId}
        />
      )}
    </div>
  )
}
