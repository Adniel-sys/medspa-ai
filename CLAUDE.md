@AGENTS.md

# Glow Medispa AI — Claude Code Context

## Project Overview
Portfolio project: AI-powered appointment + follow-up + smart assignment system for a Med Spa clinic in the Philippines. Built to simulate production deployment but not live.

**Demo Clinic:** Glow Medispa Manila (BGC, Taguig)
**Demo Login:** admin@glowmedispa.ph / Demo@1234

---

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui |
| Backend/DB | Supabase (PostgreSQL + Auth + Edge Functions + Realtime) |
| Automation | Make.com (3 scenarios: confirmation/reminders, follow-up, cancellation) |
| AI | Claude API via `@anthropic-ai/sdk` — model: `claude-haiku-4-5-20251001` |
| SMS | Semaphore (Philippines) |
| Email | Resend |
| Charts | Recharts |

---

## Key Domain Rules

### Philippine-Specific
- All datetimes stored as UTC in PostgreSQL; displayed in `Asia/Manila` (UTC+8)
- Phone numbers stored/validated as `09XXXXXXXXX` format (10 digits, starts with 09)
- Semaphore API: `https://api.semaphore.co/api/v4/messages`

### Role-Based Access
- **admin** — full access to all features
- **staff** — can view own schedule + update status on own appointments only
- Enforced in both: Supabase RLS policies AND Next.js middleware

### Booking Flow
1. User selects service → date/time → enters contact info
2. `POST /api/bookings` → upsert client → create appointment (status: pending)
3. Call `smart-assign` Edge Function → Claude assigns staff + room → status: confirmed
4. DB webhook → `trigger-make-webhook` → Make.com → confirmation SMS + email

### AI Integration Points
1. **smart-assign**: Claude returns `{ staff_id, room_id, reason, confidence }`
2. **generate-followup**: Claude generates Taglish SMS (max 160 chars) + next service recommendation
- Fallback if Claude fails: round-robin assignment, `assigned_by = 'fallback'`

---

## Conventions
- Server Components/API routes: `createClient()` from `lib/supabase/server.ts`
- Client Components: `createClient()` from `lib/supabase/client.ts`
- All dates: use `formatPhDate()` / `formatPhTime()` from `lib/utils/datetime.ts`
- Always Zod-validate Claude API JSON responses
- Use shadcn/ui components from `components/ui/` — don't create custom primitives
