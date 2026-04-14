import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { bookingSchema } from '@/lib/validations/booking'
import { addDurationToDate } from '@/lib/utils/datetime'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = bookingSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { business_id, service_id, scheduled_at, client: clientData } = parsed.data
    const supabase = await createServiceClient()

    // 1. Get service to compute ends_at
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('duration_minutes, name')
      .eq('id', service_id)
      .single()

    if (serviceError || !service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 })
    }

    const ends_at = addDurationToDate(scheduled_at, service.duration_minutes).toISOString()

    // 2. Upsert client by phone + business_id — always update name from form
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .upsert(
        {
          business_id,
          full_name: clientData.full_name,
          phone: clientData.phone,
          email: clientData.email || null,
          notes: clientData.notes || null,
        },
        { onConflict: 'business_id,phone', ignoreDuplicates: false }
      )
      .select('id, visit_count')
      .single()

    if (clientError || !client) {
      console.error('Client upsert error:', clientError)
      return NextResponse.json({ error: 'Failed to save client' }, { status: 500 })
    }

    // 3. Create appointment in 'pending' status
    const { data: appointment, error: apptError } = await supabase
      .from('appointments')
      .insert({
        business_id,
        client_id: client.id,
        service_id,
        scheduled_at,
        ends_at,
        status: 'pending',
      })
      .select('id')
      .single()

    if (apptError) {
      console.error('Appointment insert error:', apptError)
      return NextResponse.json({ error: 'Failed to create appointment' }, { status: 500 })
    }

    // 4. Call smart-assign Edge Function
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

    try {
      const assignRes = await fetch(`${supabaseUrl}/functions/v1/smart-assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          appointment_id: appointment.id,
          business_id,
          service_id,
          scheduled_at,
        }),
      })

      const assignData = await assignRes.json()

      if (!assignRes.ok) {
        console.warn('smart-assign failed:', assignData)
        // Don't fail the booking — appointment is created, just not assigned yet
      }
    } catch (assignErr) {
      console.error('smart-assign call failed:', assignErr)
    }

    // 5. Increment client visit count
    await supabase
      .from('clients')
      .update({
        visit_count: (client.visit_count || 0) + 1,
        last_visit_at: scheduled_at,
      })
      .eq('id', client.id)

    return NextResponse.json({
      success: true,
      appointment_id: appointment.id,
      message: `Your ${service.name} appointment has been confirmed!`,
    })
  } catch (err) {
    console.error('Booking error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
