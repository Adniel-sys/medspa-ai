# Glow Medispa AI — Appointment + Automation + Smart Assignment System

> Portfolio project: A production-grade AI-powered appointment management system for a Med Spa clinic in the Philippines. Built to simulate real deployment — not currently live.

**Demo Clinic:** Glow Medispa Manila, BGC Taguig  
**Demo Login:** `admin@glowmedispa.ph` / `Demo@1234`

---

## What This Does

A clinic admin can:
- Accept online bookings from clients via a public booking page
- Have AI automatically assign the best available staff member and treatment room for each booking
- Receive automated confirmation SMS + email sent to the client via Make.com
- Get 24-hour and 1-hour appointment reminders sent automatically
- Generate a personalized Taglish follow-up SMS after each completed visit (AI-written)
- When a confirmed appointment is cancelled, the system automatically finds pending clients waiting for the same service and time slot, confirms them, and sends them a confirmation

---

## Pages

| Route | Description |
|-------|-------------|
| `/book/glow-medispa-manila` | Public booking wizard (client-facing, 4 steps) |
| `/login` | Admin login |
| `/dashboard` | KPI cards + realtime activity feed |
| `/appointments` | Full appointment list with filters, search, pagination |
| `/analytics` | Charts — revenue, bookings per day, popular services |
| `/settings` | Manage staff, services, rooms, and waitlist |

---

## Architecture

```
Client (Next.js 14 — App Router)
         │
         ▼
  POST /api/bookings
         │
         ▼
Supabase PostgreSQL
  + Auth + RLS + Realtime
         │
         ├──► smart-assign (Edge Function)
         │         │
         │         ▼
         │      Groq AI (llama-3.3-70b-versatile)
         │      Assigns best staff + room
         │
         ├──► DB Webhook → trigger-make-webhook (Edge Function)
         │         │
         │         ▼
         │      Make.com (3 Automation Scenarios)
         │         │
         │         ├── Semaphore SMS (Philippines)
         │         └── Resend Email
         │
         └──► generate-followup (Edge Function)
                   │
                   ▼
               Groq AI (Taglish SMS generation)
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui |
| Database | Supabase (PostgreSQL + Auth + Realtime + Edge Functions) |
| AI | Groq API — `llama-3.3-70b-versatile` |
| Automation | Make.com (3 scenarios) |
| SMS | Semaphore (Philippines) |
| Email | Resend |
| Charts | Recharts |

---

## Key Features

### AI Smart Assignment
Every booking triggers a Groq AI call that selects the best available staff member (based on qualifications, workload, and schedule conflicts) and the correct room type. The decision reason and confidence score are stored per appointment. If AI fails, a round-robin fallback runs silently.

### 3 Make.com Automation Scenarios

**Scenario 1 — New Booking Confirmation**
```
New appointment confirmed → SMS + email to client → 24h reminder → 1h reminder
```

**Scenario 2 — Post-Visit Follow-up**
```
Appointment marked complete → Groq generates personalized Taglish SMS
→ 2h delay → SMS + email sent to client
```

**Scenario 3 — Cancellation Waitlist**
```
Confirmed appointment cancelled → find pending clients waiting for same service + time
→ call smart-assign for each → confirm their appointments → Scenario 1 fires automatically
```

### Realtime Dashboard
Supabase Realtime subscriptions push new bookings and status changes live to the admin dashboard — no page refresh needed.

### Role-Based Access
Two roles: **admin** (full access) and **staff** (own schedule + status updates only). Enforced at both the database level (Supabase RLS policies) and the application level (Next.js middleware).

### AI Follow-up Messages
After a completed visit, Groq generates a personalized SMS in Filipino-English (Taglish), mentioning the client by name, referencing the treatment they received, and recommending a next service. Messages are kept under 160 characters for SMS compatibility.

---

## Supabase Edge Functions

| Function | Purpose |
|----------|---------|
| `smart-assign` | Calls Groq AI to assign staff + room; updates appointment to confirmed |
| `generate-followup` | Generates Taglish follow-up SMS via Groq |
| `trigger-make-webhook` | Routes DB events to the correct Make.com scenario URL |
| `check-availability` | Returns available time slots for a given service and date |
| `get-waitlist` | Returns pending appointments for a given service + time (used by Make.com Scenario 3) |

> All Edge Functions deployed with `--no-verify-jwt` so Make.com can call them without an Authorization header. In a production system, a shared secret or IP allowlist would replace this.

---

## Database Schema (Key Tables)

| Table | Purpose |
|-------|---------|
| `businesses` | Clinic profile — name, slug, timezone |
| `staff` | Staff members with role (admin/staff) and active status |
| `staff_services` | Junction table — which staff can perform which services |
| `staff_availability` | Weekly availability schedule per staff member |
| `services` | Treatments — name, duration, price, required room type |
| `rooms` | Treatment rooms with type classification |
| `clients` | Client records — phone, email, visit count, notes |
| `appointments` | Core table — links client, staff, room, service; stores AI assignment reason |
| `notifications_log` | Tracks every SMS/email sent |

---

## Local Development Setup

### Prerequisites
- Node.js 18+
- Supabase CLI
- A Supabase project
- Groq API key (free at console.groq.com)
- Make.com account (free tier)
- Semaphore account (Philippines SMS)
- Resend account (email)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

# 3. Link and push schema
supabase link --project-ref your-project-ref
supabase db push

# 4. Deploy Edge Functions
supabase functions deploy smart-assign --no-verify-jwt
supabase functions deploy generate-followup --no-verify-jwt
supabase functions deploy trigger-make-webhook --no-verify-jwt
supabase functions deploy check-availability --no-verify-jwt
supabase functions deploy get-waitlist --no-verify-jwt

# 5. Set Edge Function secrets
supabase secrets set GROQ_API_KEY=gsk_...
supabase secrets set MAKE_WEBHOOK_URL=https://hook.eu1.make.com/...
supabase secrets set MAKE_FOLLOWUP_WEBHOOK_URL=https://hook.eu1.make.com/...
supabase secrets set MAKE_CANCELLATION_WEBHOOK_URL=https://hook.eu1.make.com/...
supabase secrets set RESEND_API_KEY=re_...
supabase secrets set RESEND_FROM_EMAIL=noreply@yourdomain.com

# 6. Run dev server
npm run dev
```

### Seed Demo Data
After creating `admin@glowmedispa.ph` in Supabase Auth, update the UUID in `supabase/migrations/0003_seed_data.sql` and run it in the Supabase SQL editor.

---

## Philippine-Specific Notes

- All datetimes stored as UTC in PostgreSQL; displayed in `Asia/Manila` (UTC+8) throughout the UI
- Phone numbers stored and validated in `09XXXXXXXXX` format (10 digits)
- Semaphore free tier: 5 SMS/day — sufficient for demo purposes
- Follow-up messages written in Taglish (Filipino-English mix) as is standard for Philippine business SMS

---

## Known Trade-offs

| Trade-off | Reason |
|-----------|--------|
| Make.com as automation layer | No-code tool, faster to build; single point of failure in production |
| `--no-verify-jwt` on Edge Functions | Make.com can't handle long JWT strings; production would use a shared secret |
| Groq instead of a fine-tuned model | Free tier, fast responses; AI reasoning is functional but not clinic-specific |
| No automated tests | Portfolio scope; core flows manually verified end-to-end |
