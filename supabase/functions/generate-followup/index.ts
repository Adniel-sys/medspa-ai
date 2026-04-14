import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const GROQ_MODEL = 'llama-3.3-70b-versatile'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { appointment_id } = await req.json()

    if (!appointment_id) {
      return new Response(JSON.stringify({ error: 'appointment_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get appointment with all related data
    const { data: appointment } = await supabase
      .from('appointments')
      .select(`
        scheduled_at,
        client:client_id(full_name, visit_count, notes),
        service:service_id(name),
        staff:staff_id(full_name),
        business:business_id(name)
      `)
      .eq('id', appointment_id)
      .single()

    if (!appointment) {
      return new Response(JSON.stringify({ error: 'Appointment not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const client = appointment.client as any
    const service = appointment.service as any
    const staff = appointment.staff as any
    const business = appointment.business as any

    const appointmentDatePH = new Date(appointment.scheduled_at).toLocaleString('en-PH', {
      timeZone: 'Asia/Manila',
      dateStyle: 'long',
    })

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('GROQ_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 300,
        messages: [
          {
            role: 'user',
            content: `You are a warm, professional client relations assistant for ${business.name}, a medical spa in the Philippines.
Write short, friendly messages in Filipino-English (Taglish is encouraged — keep it natural and warm).
Never use generic templates. Personalize based on the client's details.
Keep SMS under 160 characters. Respond with ONLY valid JSON — no markdown.

CLIENT: ${client.full_name} (visit #${client.visit_count})
SERVICE RECEIVED: ${service.name} with ${staff?.full_name || 'our therapist'}
DATE: ${appointmentDatePH}
CLIENT NOTES: ${client.notes || 'none'}

Write a follow-up SMS (max 160 chars) that:
1. Checks how they're feeling after the treatment
2. Thanks them warmly
3. Softly suggests their next visit

Also suggest the most logical follow-up service based on: ${service.name}

Return ONLY this JSON (no other text):
{"sms_message":"<message under 160 chars>","recommended_next_service":"<service name>"}`,
          },
        ],
      }),
    })

    const groqData = await groqRes.json()
    const rawText = groqData.choices?.[0]?.message?.content?.trim() ?? ''

    const fallbackMessage = `Hi ${client.full_name}! Kumusta after your ${service.name}? Salamat sa pagbisita sa ${business.name}! See you again soon! 💙`
    let result: { sms_message: string; recommended_next_service?: string }

    try {
      // Strip markdown code blocks if model wrapped response in them
      const cleaned = rawText.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      const parsed = JSON.parse(cleaned || '{}')
      result = {
        sms_message: parsed.sms_message || fallbackMessage,
        recommended_next_service: parsed.recommended_next_service,
      }
    } catch {
      result = { sms_message: fallbackMessage }
    }

    // Ensure SMS is within 160 chars
    if (result.sms_message.length > 160) {
      result.sms_message = result.sms_message.substring(0, 157) + '...'
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('generate-followup error:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
