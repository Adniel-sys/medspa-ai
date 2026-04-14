interface SemaphoreMessage {
  apikey: string
  number: string
  message: string
  sendername: string
}

interface SemaphoreResponse {
  message_id: number
  user_id: number
  user: string
  account_status: string
  network: string
  status: string
  text: string
  code: string
  recipient: string
  sender_name: string
}

export async function sendSMS(to: string, message: string): Promise<{ success: boolean; error?: string }> {
  const apiKey = process.env.SEMAPHORE_API_KEY
  const senderName = process.env.SEMAPHORE_SENDER_NAME || 'MedSpaAI'

  if (!apiKey) {
    console.warn('SEMAPHORE_API_KEY not set — SMS not sent')
    return { success: false, error: 'API key not configured' }
  }

  const payload: SemaphoreMessage = {
    apikey: apiKey,
    number: to,
    message,
    sendername: senderName,
  }

  try {
    const res = await fetch('https://api.semaphore.co/api/v4/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const text = await res.text()
      return { success: false, error: text }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
