import Anthropic from '@anthropic-ai/sdk'

// Singleton — only instantiated server-side (API routes / Edge Functions)
let client: Anthropic | null = null

export function getClaudeClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    })
  }
  return client
}

export const CLAUDE_MODEL = 'claude-haiku-4-5-20251001' // fast + cost-effective for assignment tasks
