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
    const { appointment_id, business_id, service_id, scheduled_at } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // 1. Get service details
    const { data: service } = await supabase
      .from('services')
      .select('name, duration_minutes, room_type_required')
      .eq('id', service_id)
      .single()

    if (!service) throw new Error('Service not found')

    const scheduledDate = new Date(scheduled_at)
    const endsAt = new Date(scheduledDate.getTime() + service.duration_minutes * 60000)

    // 2. Get qualified staff (can do this service, is active, available at this time)
    const { data: staffServices } = await supabase
      .from('staff_services')
      .select('staff_id, staff:staff_id(id, full_name, is_active)')
      .eq('service_id', service_id)

    const qualifiedStaffIds = (staffServices || [])
      .filter((ss: any) => ss.staff?.is_active)
      .map((ss: any) => ss.staff_id)

    if (qualifiedStaffIds.length === 0) {
      await supabase.from('appointments').update({
        ai_assignment_reason: 'No qualified staff — manual assignment required',
      }).eq('id', appointment_id)
      return new Response(
        JSON.stringify({ error: 'No qualified staff available', assigned_by: 'fallback' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 3. Filter out staff with conflicting appointments
    const { data: conflicts } = await supabase
      .from('appointments')
      .select('staff_id')
      .in('staff_id', qualifiedStaffIds)
      .not('status', 'in', '("cancelled","no_show")')
      .lt('scheduled_at', endsAt.toISOString())
      .gt('ends_at', scheduledDate.toISOString())

    const conflictingStaffIds = new Set((conflicts || []).map((c: any) => c.staff_id))
    const availableStaffIds = qualifiedStaffIds.filter((id: string) => !conflictingStaffIds.has(id))

    if (availableStaffIds.length === 0) {
      await supabase.from('appointments').update({
        ai_assignment_reason: 'All staff booked at this time — manual assignment required',
      }).eq('id', appointment_id)
      return new Response(
        JSON.stringify({ error: 'All qualified staff are booked at this time', assigned_by: 'fallback' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 4. Get load scores (appointments in past 7 days per staff)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const { data: recentAppts } = await supabase
      .from('appointments')
      .select('staff_id')
      .in('staff_id', availableStaffIds)
      .gte('scheduled_at', sevenDaysAgo)
      .not('status', 'in', '("cancelled","no_show")')

    const loadMap: Record<string, number> = {}
    availableStaffIds.forEach((id: string) => { loadMap[id] = 0 })
    ;(recentAppts || []).forEach((a: any) => { loadMap[a.staff_id] = (loadMap[a.staff_id] || 0) + 1 })

    // 5. Get staff details for prompt
    const { data: staffDetails } = await supabase
      .from('staff')
      .select('id, full_name')
      .in('id', availableStaffIds)

    const staffCandidates = (staffDetails || []).map((s: any) => ({
      id: s.id,
      full_name: s.full_name,
      load_score: loadMap[s.id] || 0,
      services_performed: [service.name], // simplified
    }))

    // 6. Get available rooms matching room_type
    const { data: roomConflicts } = await supabase
      .from('appointments')
      .select('room_id')
      .not('status', 'in', '("cancelled","no_show")')
      .lt('scheduled_at', endsAt.toISOString())
      .gt('ends_at', scheduledDate.toISOString())

    const conflictingRoomIds = new Set((roomConflicts || []).map((c: any) => c.room_id).filter(Boolean))

    const { data: rooms } = await supabase
      .from('rooms')
      .select('id, name, room_type')
      .eq('business_id', business_id)
      .eq('room_type', service.room_type_required)
      .eq('is_active', true)

    const availableRooms = (rooms || []).filter((r: any) => !conflictingRoomIds.has(r.id))

    if (availableRooms.length === 0) {
      await supabase
        .from('appointments')
        .update({
          ai_assignment_reason: 'No rooms available at this time — manual assignment required',
        })
        .eq('id', appointment_id)

      return new Response(
        JSON.stringify({ error: 'No rooms available', assigned_by: 'fallback' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 7. Build Claude prompt and call AI
    const scheduledPH = scheduledDate.toLocaleString('en-PH', { timeZone: 'Asia/Manila' })

    const staffList = staffCandidates
      .map(s => `- ${s.full_name} (id: ${s.id}) | load: ${s.load_score} appts this week`)
      .join('\n')

    const roomList = availableRooms
      .map((r: any) => `- ${r.name} (id: ${r.id}) | type: ${r.room_type}`)
      .join('\n')

    let assignmentResult: { staff_id: string; room_id: string; reason: string; confidence: number } | null = null

    try {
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
              content: `You are an intelligent scheduling assistant for a medical spa.
Assign the best staff and room for this appointment.
Prefer staff with lower load score (fairness). Match room type exactly.
Respond with ONLY valid JSON — no markdown, no explanation outside the JSON.

SERVICE: ${service.name} (${service.duration_minutes} min) — requires room type: ${service.room_type_required}
SCHEDULED: ${scheduledPH}

AVAILABLE STAFF:
${staffList}

AVAILABLE ROOMS:
${roomList}

Return this JSON exactly:
{"staff_id":"<uuid>","room_id":"<uuid>","reason":"<1-2 sentence explanation>","confidence":<0.0-1.0>}`,
            },
          ],
        }),
      })

      const groqData = await groqRes.json()

      if (!groqRes.ok) {
        console.error('Groq API error:', JSON.stringify(groqData))
        throw new Error(`Groq API returned ${groqRes.status}: ${groqData?.error?.message ?? 'unknown'}`)
      }

      const rawText = groqData.choices?.[0]?.message?.content?.trim() ?? ''
      console.log('Groq raw response:', rawText)

      // Strip markdown fences, then extract the first JSON object via regex
      const stripped = rawText.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      const jsonMatch = stripped.match(/\{[\s\S]*\}/)
      if (!jsonMatch) throw new Error(`No JSON object found in Groq response: ${rawText}`)
      const parsed = JSON.parse(jsonMatch[0])

      // Validate that returned IDs actually exist in our candidate lists
      const staffValid = staffCandidates.some(s => s.id === parsed.staff_id)
      const roomValid = availableRooms.some((r: any) => r.id === parsed.room_id)

      console.log('Parsed assignment:', JSON.stringify(parsed), '| staffValid:', staffValid, '| roomValid:', roomValid)

      if (staffValid && roomValid) {
        assignmentResult = parsed
      } else {
        throw new Error(`Invalid IDs from Groq — staff: ${parsed.staff_id} (valid: ${staffValid}), room: ${parsed.room_id} (valid: ${roomValid})`)
      }
    } catch (aiErr) {
      console.error('Groq assignment failed:', aiErr)
    }

    // Fallback: round-robin if AI failed
    if (!assignmentResult) {
      const fallbackStaff = staffCandidates.sort((a, b) => a.load_score - b.load_score)[0]
      const fallbackRoom = availableRooms[0]
      assignmentResult = {
        staff_id: fallbackStaff.id,
        room_id: fallbackRoom.id,
        reason: 'Fallback: round-robin assignment (AI unavailable)',
        confidence: 0,
      }
    }

    // 8. Update appointment
    await supabase
      .from('appointments')
      .update({
        staff_id: assignmentResult.staff_id,
        room_id: assignmentResult.room_id,
        status: 'confirmed',
        assigned_by: assignmentResult.confidence > 0 ? 'ai' : 'fallback',
        ai_assignment_reason: assignmentResult.reason,
      })
      .eq('id', appointment_id)

    return new Response(JSON.stringify({ ...assignmentResult, assigned_by: assignmentResult.confidence > 0 ? 'ai' : 'fallback' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('smart-assign error:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
