import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    const payload = await req.json()
    const record = payload.record

    if (!record) {
      return new Response('No record in payload', { status: 400 })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Enrich appointment with joined data
    const { data: appointment } = await supabase
      .from('appointments')
      .select(`
        *,
        client:client_id(full_name, email, phone),
        service:service_id(name, duration_minutes, price),
        staff:staff_id(full_name, email),
        room:room_id(name),
        business:business_id(name, phone)
      `)
      .eq('id', record.id)
      .single()

    if (!appointment) {
      return new Response('Appointment not found', { status: 404 })
    }

    const makeWebhookUrl = Deno.env.get('MAKE_WEBHOOK_URL')
    const webhookSecret = Deno.env.get('MAKE_WEBHOOK_SECRET')

    if (!makeWebhookUrl) {
      console.warn('MAKE_WEBHOOK_URL not set — skipping Make.com trigger')
      return new Response('Make webhook URL not configured', { status: 200 })
    }

    const scheduledAt = new Date(appointment.scheduled_at)
    const endsAt = new Date(appointment.ends_at)

    const phDateOptions: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }
    const phTimeOptions: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', hour12: true }

    const enrichedPayload = {
      event_type: payload.type,
      appointment,
      scheduled_at_formatted: scheduledAt.toLocaleDateString('en-PH', phDateOptions) + ' · ' + scheduledAt.toLocaleTimeString('en-PH', phTimeOptions),
      ends_at_formatted: endsAt.toLocaleTimeString('en-PH', phTimeOptions),
      triggered_at: new Date().toISOString(),
    }

    const res = await fetch(makeWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': webhookSecret || '',
      },
      body: JSON.stringify(enrichedPayload),
    })

    if (!res.ok) {
      const text = await res.text()
      console.error('Make.com webhook failed:', text)
      return new Response(`Make webhook error: ${text}`, { status: 500 })
    }

    // Also fire follow-up webhook when appointment is completed
    const makeFollowupUrl = Deno.env.get('MAKE_FOLLOWUP_WEBHOOK_URL')
    if (makeFollowupUrl && appointment.status === 'completed') {
      await fetch(makeFollowupUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedPayload),
      })
    }

    // Fire cancellation webhook when appointment is cancelled
    const makeCancellationUrl = Deno.env.get('MAKE_CANCELLATION_WEBHOOK_URL')
    if (makeCancellationUrl && appointment.status === 'cancelled') {
      await fetch(makeCancellationUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedPayload),
      })
    }

    return new Response('OK', { status: 200 })
  } catch (err) {
    console.error('trigger-make-webhook error:', err)
    return new Response(String(err), { status: 500 })
  }
})
