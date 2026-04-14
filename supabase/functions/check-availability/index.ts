import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { business_id, service_id, date } = await req.json()

    if (!business_id || !service_id || !date) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get service duration
    const { data: service } = await supabase
      .from('services')
      .select('duration_minutes')
      .eq('id', service_id)
      .single()

    if (!service) {
      return new Response(JSON.stringify({ error: 'Service not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const duration = service.duration_minutes

    // Get staff qualified for this service with availability on this day
    const dateObj = new Date(date)
    const dayOfWeek = dateObj.getDay()

    const { data: qualifiedStaff } = await supabase
      .from('staff_services')
      .select(`
        staff_id,
        staff:staff_id (
          id,
          full_name,
          is_active,
          staff_availability (day_of_week, start_time, end_time, is_available)
        )
      `)
      .eq('service_id', service_id)

    // Get existing appointments for this date
    const startOfDay = `${date}T00:00:00+08:00`
    const endOfDay = `${date}T23:59:59+08:00`

    const { data: existingAppointments } = await supabase
      .from('appointments')
      .select('scheduled_at, ends_at, staff_id')
      .eq('business_id', business_id)
      .gte('scheduled_at', startOfDay)
      .lte('scheduled_at', endOfDay)
      .not('status', 'in', '("cancelled","no_show")')

    // Generate 30-min time slots from earliest available staff time to latest
    const slots: { time: string; available_staff_count: number }[] = []

    // Collect working hours from qualified staff on this day
    let earliestStart = 18 * 60 // default
    let latestEnd = 9 * 60      // default

    const staffAvailabilities: { start: number; end: number }[] = []

    for (const qs of qualifiedStaff || []) {
      const staffData = qs.staff as any
      if (!staffData?.is_active) continue

      const dayAvail = staffData.staff_availability?.find(
        (a: any) => a.day_of_week === dayOfWeek && a.is_available
      )
      if (!dayAvail) continue

      const [sh, sm] = dayAvail.start_time.split(':').map(Number)
      const [eh, em] = dayAvail.end_time.split(':').map(Number)
      const startMins = sh * 60 + sm
      const endMins = eh * 60 + em

      earliestStart = Math.min(earliestStart, startMins)
      latestEnd = Math.max(latestEnd, endMins)
      staffAvailabilities.push({ start: startMins, end: endMins })
    }

    if (staffAvailabilities.length === 0) {
      return new Response(JSON.stringify({ slots: [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Generate slots in 30-min increments
    let currentSlot = earliestStart
    while (currentSlot + duration <= latestEnd) {
      const slotEnd = currentSlot + duration

      // Count how many staff are available for this slot
      let availableCount = 0
      for (const sa of staffAvailabilities) {
        if (sa.start <= currentSlot && sa.end >= slotEnd) {
          // Check if this staff has a conflicting appointment
          const slotStartISO = new Date(
            dateObj.getFullYear(),
            dateObj.getMonth(),
            dateObj.getDate(),
            Math.floor(currentSlot / 60),
            currentSlot % 60
          ).toISOString()

          const hasConflict = (existingAppointments || []).some((appt: any) => {
            const apptStart = new Date(appt.scheduled_at).getTime()
            const apptEnd = new Date(appt.ends_at).getTime()
            const slotStartMs = new Date(slotStartISO).getTime()
            const slotEndMs = slotStartMs + duration * 60000
            return apptStart < slotEndMs && apptEnd > slotStartMs
          })

          if (!hasConflict) availableCount++
        }
      }

      if (availableCount > 0) {
        const h = Math.floor(currentSlot / 60)
        const m = currentSlot % 60
        const ampm = h < 12 ? 'AM' : 'PM'
        const displayH = h % 12 === 0 ? 12 : h % 12
        slots.push({
          time: `${displayH}:${m.toString().padStart(2, '0')} ${ampm}`,
          available_staff_count: availableCount,
        })
      }

      currentSlot += 30
    }

    return new Response(JSON.stringify({ slots }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
