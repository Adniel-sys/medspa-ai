interface EmailPayload {
  to: string
  subject: string
  html: string
}

export async function sendEmail(payload: EmailPayload): Promise<{ success: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL || 'noreply@medspa.ai'

  if (!apiKey) {
    console.warn('RESEND_API_KEY not set — email not sent')
    return { success: false, error: 'API key not configured' }
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      }),
    })

    if (!res.ok) {
      const body = await res.json()
      return { success: false, error: body.message }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

export function buildConfirmationEmail(params: {
  clientName: string
  serviceName: string
  staffName: string
  scheduledAt: string
  businessName: string
  businessPhone: string
}): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
  <h2 style="color: #0f766e;">Appointment Confirmed ✓</h2>
  <p>Hi <strong>${params.clientName}</strong>,</p>
  <p>Your appointment has been confirmed at <strong>${params.businessName}</strong>.</p>
  <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
    <tr><td style="padding: 8px; color: #666;">Service</td><td style="padding: 8px; font-weight: bold;">${params.serviceName}</td></tr>
    <tr style="background:#f9f9f9;"><td style="padding: 8px; color: #666;">Date & Time</td><td style="padding: 8px; font-weight: bold;">${params.scheduledAt}</td></tr>
    <tr><td style="padding: 8px; color: #666;">Your Therapist</td><td style="padding: 8px; font-weight: bold;">${params.staffName}</td></tr>
  </table>
  <p>Need to reschedule? Contact us at <a href="tel:${params.businessPhone}">${params.businessPhone}</a>.</p>
  <p style="color: #666; font-size: 12px;">See you soon! — ${params.businessName} Team</p>
</body>
</html>`
}

export function buildReminderEmail(params: {
  clientName: string
  serviceName: string
  scheduledAt: string
  businessName: string
  hoursUntil: number
}): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
  <h2 style="color: #0f766e;">Reminder: ${params.hoursUntil}h until your appointment</h2>
  <p>Hi <strong>${params.clientName}</strong>,</p>
  <p>Just a reminder that your <strong>${params.serviceName}</strong> appointment is in <strong>${params.hoursUntil} hours</strong>.</p>
  <p><strong>When:</strong> ${params.scheduledAt}</p>
  <p>We look forward to seeing you at ${params.businessName}!</p>
</body>
</html>`
}
