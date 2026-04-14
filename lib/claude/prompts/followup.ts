import { z } from 'zod'

export const followupOutputSchema = z.object({
  sms_message: z.string().max(160),
  recommended_next_service: z.string().optional(),
})

export type FollowupOutput = z.infer<typeof followupOutputSchema>

interface FollowupPromptParams {
  business_name: string
  client_name: string
  visit_count: number
  service_name: string
  staff_name: string
  appointment_date_ph: string
  client_notes: string | null
}

export function buildFollowupPrompt(params: FollowupPromptParams) {
  return {
    system: `You are a warm, professional client relations assistant for ${params.business_name}, a medical spa in the Philippines.
Write short, friendly messages in Filipino-English (Taglish is acceptable and encouraged — keep it natural and warm).
Never use generic templates. Personalize based on the client's details.
Keep SMS under 160 characters. Always respond with valid JSON only.`,

    user: `CLIENT: ${params.client_name} (visit #${params.visit_count})
SERVICE RECEIVED: ${params.service_name} with ${params.staff_name}
DATE: ${params.appointment_date_ph}
CLIENT NOTES: ${params.client_notes || 'none'}

Write a follow-up SMS (max 160 chars) that:
1. Checks how they're feeling after the treatment
2. Thanks them warmly
3. Softly suggests their next visit

Also suggest the most logical follow-up service based on: ${params.service_name}

Return exactly this JSON:
{
  "sms_message": "<message under 160 chars>",
  "recommended_next_service": "<service name or null>"
}`,
  }
}
