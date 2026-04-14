import { z } from 'zod'

export const assignmentOutputSchema = z.object({
  staff_id: z.string().uuid(),
  room_id: z.string().uuid(),
  reason: z.string(),
  confidence: z.number().min(0).max(1),
})

export type AssignmentOutput = z.infer<typeof assignmentOutputSchema>

interface StaffCandidate {
  id: string
  full_name: string
  load_score: number     // appointments in the last 7 days
  services_performed: string[]
}

interface RoomCandidate {
  id: string
  name: string
  room_type: string
}

interface AssignmentPromptParams {
  service_name: string
  duration_minutes: number
  room_type_required: string
  scheduled_at_ph: string  // formatted in Asia/Manila time
  staff_candidates: StaffCandidate[]
  room_candidates: RoomCandidate[]
}

export function buildAssignmentPrompt(params: AssignmentPromptParams) {
  const staffList = params.staff_candidates
    .map(
      (s) =>
        `- ${s.full_name} (id: ${s.id}) | load: ${s.load_score} appts this week | has done: ${s.services_performed.join(', ') || 'none listed'}`
    )
    .join('\n')

  const roomList = params.room_candidates
    .map((r) => `- ${r.name} (id: ${r.id}) | type: ${r.room_type}`)
    .join('\n')

  return {
    system: `You are an intelligent scheduling assistant for a medical spa clinic in the Philippines.
Your task is to assign the most suitable staff member and treatment room for an appointment.
Always prioritize fairness (lower load score = preferred), then competency (has done the service before).
Match room type exactly. Always respond with valid JSON only — no markdown, no explanation outside the JSON.`,

    user: `SERVICE: ${params.service_name} (${params.duration_minutes} min) — requires room type: ${params.room_type_required}
SCHEDULED: ${params.scheduled_at_ph}

AVAILABLE STAFF (already filtered: qualified + available at this time):
${staffList}

AVAILABLE ROOMS (already filtered: correct type + not booked):
${roomList}

Return exactly this JSON structure:
{
  "staff_id": "<uuid>",
  "room_id": "<uuid>",
  "reason": "<1-2 sentence explanation of why this staff and room were chosen>",
  "confidence": <0.0 to 1.0>
}`,
  }
}
