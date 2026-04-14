'use client'

import { useState, useEffect } from 'react'
import { Service } from '@/types/database'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { format, addDays, startOfDay, isBefore, parseISO } from 'date-fns'

interface Props {
  businessId: string
  service: Service
  selectedDate: string | null
  selectedTime: string | null
  onSelect: (date: string, time: string, scheduledAt: string) => void
  onNext: () => void
  onBack: () => void
}

interface Slot {
  time: string
  available_staff_count: number
}

export default function DateTimePicker({ businessId, service, selectedDate, selectedTime, onSelect, onNext, onBack }: Props) {
  const [date, setDate] = useState<string>(selectedDate || format(new Date(), 'yyyy-MM-dd'))
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(selectedTime)
  const [weekOffset, setWeekOffset] = useState(0)

  const today = startOfDay(new Date())

  // Generate 14-day date options
  const dateOptions = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i + weekOffset * 7)
    return {
      value: format(d, 'yyyy-MM-dd'),
      dayName: format(d, 'EEE'),
      dayNum: format(d, 'd'),
      monthName: format(d, 'MMM'),
    }
  })

  useEffect(() => {
    fetchSlots(date)
  }, [date])

  async function fetchSlots(forDate: string) {
    setLoading(true)
    setSlots([])
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-availability`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ business_id: businessId, service_id: service.id, date: forDate }),
        }
      )
      const data = await res.json()
      setSlots(data.slots || [])
    } catch {
      setSlots([])
    } finally {
      setLoading(false)
    }
  }

  function handleSlotSelect(slot: Slot) {
    setSelectedSlot(slot.time)
    // Convert display time to UTC ISO
    const [timePart, ampm] = slot.time.split(' ')
    const [h, m] = timePart.split(':').map(Number)
    let hour24 = h
    if (ampm === 'PM' && h !== 12) hour24 += 12
    if (ampm === 'AM' && h === 12) hour24 = 0
    // date is in PH time; UTC = PH - 8h
    const phDate = new Date(`${date}T${String(hour24).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+08:00`)
    onSelect(date, slot.time, phDate.toISOString())
  }

  const canProceed = selectedSlot !== null

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Pick a Date & Time</h2>
          <p className="text-sm text-slate-500">{service.name} · {service.duration_minutes} min</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onBack} className="text-slate-500">
          <ChevronLeft size={16} /> Back
        </Button>
      </div>

      {/* Date strip */}
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="icon" className="h-8 w-8"
          onClick={() => setWeekOffset((w) => Math.max(w - 1, 0))}
          disabled={weekOffset === 0}
        >
          <ChevronLeft size={16} />
        </Button>
        <div className="flex gap-1.5 overflow-x-auto flex-1">
          {dateOptions.slice(0, 7).map((d) => (
            <button
              key={d.value}
              onClick={() => { setDate(d.value); setSelectedSlot(null) }}
              className={`flex flex-col items-center min-w-[46px] px-2 py-2 rounded-xl text-sm transition-all
                ${d.value === date
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-teal-50 hover:text-teal-700'}`}
            >
              <span className="text-xs opacity-70">{d.dayName}</span>
              <span className="font-semibold">{d.dayNum}</span>
              <span className="text-xs opacity-60">{d.monthName}</span>
            </button>
          ))}
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8"
          onClick={() => setWeekOffset((w) => w + 1)}
        >
          <ChevronRight size={16} />
        </Button>
      </div>

      {/* Time slots */}
      <div className="mb-6">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
          Available times for {format(parseISO(date), 'MMMM d, yyyy')}
        </p>

        {loading ? (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <p className="text-sm">No available slots on this date.</p>
            <p className="text-xs mt-1">Try a different day.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {slots.map((slot) => (
              <button
                key={slot.time}
                onClick={() => handleSlotSelect(slot)}
                className={`py-2.5 px-3 rounded-xl text-sm font-medium border transition-all
                  ${selectedSlot === slot.time
                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:bg-teal-50'}`}
              >
                {slot.time}
              </button>
            ))}
          </div>
        )}
      </div>

      <Button
        className="w-full bg-teal-600 hover:bg-teal-700"
        disabled={!canProceed}
        onClick={onNext}
      >
        Continue
      </Button>
    </div>
  )
}
