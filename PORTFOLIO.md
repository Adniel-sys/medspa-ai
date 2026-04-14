# Project Documentation — Glow Medispa AI System

## Overview

**Glow Medispa AI** is a full-stack appointment management system built for a fictional Med Spa clinic in the Philippines. The project simulates a production-grade system that combines AI decision-making, real-time automation, and a role-based admin dashboard — designed to replace manual scheduling and follow-up workflows in a clinic setting.

This is a portfolio project. It is not live but is fully functional when run locally or demoed from the repository.

---

## Problem It Solves

A typical med spa clinic in the Philippines manages appointments manually:
- Staff assignment is done by the receptionist based on memory or a whiteboard
- Confirmation and reminder messages are sent manually via text
- Follow-up messages after a visit rarely happen
- When a client cancels, no one notifies the next client waiting

This system automates all of that — from the moment a client books online to the follow-up SMS sent hours after their visit.

---

## What I Built

### 1. Public Booking Wizard
A 4-step booking page accessible to clients without an account.

**Step 1 — Choose a Service**
The client sees all available treatments with duration and price.

**Step 2 — Pick a Date & Time**
A date strip showing the next 14 days. Available time slots are fetched live from a Supabase Edge Function that checks staff availability and room conflicts in real time.

**Step 3 — Enter Contact Info**
The client enters their name, Philippine mobile number (09XXXXXXXXX format), email, and optional notes. The form validates the phone number format and shows clear inline + toast error messages if the booking fails.

**Step 4 — Confirmation**
Shows booking details and informs the client they'll receive a confirmation SMS once approved.

---

### 2. AI Smart Assignment
Every new booking triggers a Groq AI call (`llama-3.3-70b-versatile`) that:
- Checks which staff members are qualified to perform the service
- Removes staff with conflicting appointments at that time
- Calculates a load score (appointments in the past 7 days per staff)
- Selects the best available room matching the required room type
- Returns a JSON decision: `{ staff_id, room_id, reason, confidence }`

The appointment is then updated to `confirmed` with the assigned staff and room. The AI's reasoning is stored per appointment and visible in the admin dashboard.

If the AI call fails for any reason, a round-robin fallback runs silently — the appointment is still confirmed, just without AI reasoning.

---

### 3. Make.com Automation (3 Scenarios)

**Scenario 1 — New Booking Confirmation**
When an appointment is confirmed, a Supabase DB webhook fires → `trigger-make-webhook` Edge Function → Make.com sends:
- Confirmation SMS via Semaphore (Philippines)
- Confirmation email via Resend
- 24-hour reminder SMS
- 1-hour reminder SMS

**Scenario 2 — Post-Visit Follow-up**
When an appointment is marked `completed`, Groq generates a personalized SMS in Taglish (Filipino-English mix), mentioning the client by name, referencing their treatment, and recommending a next service. The message is kept under 160 characters for SMS compatibility. It is sent 2 hours after completion.

**Scenario 3 — Cancellation Waitlist**
When a confirmed appointment is cancelled:
1. Make.com calls the `get-waitlist` Edge Function with the cancelled appointment's `service_id` and `scheduled_at`
2. The function returns pending appointments waiting for the exact same service and time slot
3. Make.com loops through each and calls `smart-assign` for each one
4. Each confirmed appointment triggers Scenario 1 — the waiting client receives a confirmation SMS automatically

---

### 4. Admin Dashboard

**Overview Page**
- KPI cards: today's bookings, today's revenue, pending appointments, staff utilization
- Realtime activity feed powered by Supabase Realtime subscriptions — new bookings appear live without page refresh

**Appointments Page**
- Full appointment list with client name search
- Filter by status, staff member, and service
- Pagination (10 per page)
- Status transition buttons (pending → confirmed → in progress → completed / cancelled / no show)
- Each appointment shows the AI assignment reason and confidence score
- Toast notifications on every status change

**Analytics Page**
- Bookings per day (line chart)
- Revenue per day (bar chart)
- Top services by booking count (horizontal bar)
- Appointment status distribution (pie chart)
- CSV export for all data

**Settings Page**
- Staff management — add, edit, delete staff members with role assignment (admin/staff)
- Service management — name, duration, price, required room type
- Room management — name, room type, active/inactive
- Waitlist view — read-only list of pending appointments ordered by booking date

---

### 5. Role-Based Access Control

Two roles with different access levels:

| Feature | Admin | Staff |
|---------|-------|-------|
| View all appointments | ✅ | ❌ |
| View own schedule | ✅ | ✅ |
| Change appointment status | ✅ | ✅ (own only) |
| Manage staff / services / rooms | ✅ | ❌ |
| View analytics | ✅ | ❌ |

Access is enforced at two layers:
- **Database level** — Supabase Row Level Security (RLS) policies prevent unauthorized queries at the SQL level
- **Application level** — Next.js middleware redirects unauthorized users before the page renders

---

## Technical Architecture

```
Client Browser
      │
      ▼
Next.js 14 (App Router) — Vercel
      │
      ├── Server Components → Supabase PostgreSQL (direct queries)
      ├── Client Components → Supabase Realtime (live updates)
      └── API Routes → Supabase Edge Functions
                              │
                    ┌─────────┴──────────┐
                    ▼                    ▼
              Groq AI API          Make.com Webhooks
         (llama-3.3-70b)                 │
         Smart assignment         ┌──────┴──────┐
         Follow-up SMS            ▼             ▼
                            Semaphore       Resend
                           (SMS — PH)      (Email)
```

---

## Key Technical Decisions

### Why Groq instead of OpenAI?
Groq offers a free tier with fast inference. For a portfolio project, this avoids billing while still demonstrating real AI integration. The `llama-3.3-70b-versatile` model reliably returns structured JSON for the assignment task.

### Why Make.com for automation?
Make.com allows visual automation workflows without managing a queue or scheduler. For a portfolio demonstrating full-stack breadth, it shows no-code/automation tool proficiency alongside the code. The trade-off — Make.com is a third-party dependency — is acknowledged in the README.

### Why Supabase Edge Functions for `get-waitlist`?
Make.com's HTTP module cannot handle PostgREST join syntax (parentheses in URLs get mangled). A dedicated Edge Function was created to accept simple query parameters and handle the database query internally. This is a real debugging decision made during development, not a tutorial pattern.

### Why `--no-verify-jwt` on Edge Functions?
Make.com cannot handle the length of a Supabase JWT in an Authorization header. Deploying with `--no-verify-jwt` removes the header requirement. In a production system, this would be replaced with a shared secret or IP allowlist. The trade-off is documented in the README.

---

## Challenges Encountered

### 1. Groq model deprecation
During development, the original model (`llama3-8b-8192`) was decommissioned by Groq mid-project. The fix required updating both `smart-assign` and `generate-followup` Edge Functions to `llama-3.3-70b-versatile` and redeploying. This also improved JSON reliability — the 70B model follows strict output instructions more consistently than the 8B model.

### 2. Make.com HTTP module limitations
Make.com's HTTP module mangles URLs containing parentheses, breaking PostgREST join syntax (`clients(full_name,phone)`). The solution was creating a dedicated `get-waitlist` Edge Function that Make.com calls with simple key-value query parameters, keeping the complex DB logic server-side.

### 3. Supabase secret management
The Make.com cancellation webhook URL was initially stored as a raw token instead of the full URL due to a Supabase dashboard UI bug. The fix required using the Supabase CLI (`supabase secrets set`) to force the correct value, bypassing the UI.

### 4. JWT header length
Make.com rejected requests with a long Supabase JWT in the Authorization header. Resolved by redeploying all Make.com-facing Edge Functions with `--no-verify-jwt`.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14 (App Router) | Server + client rendering, routing |
| Language | TypeScript | Type safety across the codebase |
| Styling | Tailwind CSS + shadcn/ui | Utility-first CSS + accessible components |
| Database | Supabase (PostgreSQL) | Data storage, RLS, auth |
| Realtime | Supabase Realtime | Live dashboard updates |
| Edge Functions | Supabase (Deno runtime) | Serverless API functions |
| AI | Groq API (`llama-3.3-70b-versatile`) | Smart assignment + SMS generation |
| Automation | Make.com | Multi-step notification workflows |
| SMS | Semaphore | Philippine SMS delivery |
| Email | Resend | Transactional email delivery |
| Charts | Recharts | Analytics visualizations |
| Validation | Zod | Runtime schema validation |
| Forms | React Hook Form | Form state + validation |

---

## Project Scope and Limitations

This project was built as a portfolio piece by a beginner developer. It is intentionally scoped to demonstrate breadth of integrations rather than production hardening.

**Known limitations:**
- No automated tests — flows were manually verified end-to-end
- Make.com free tier limits automation runs per month
- Semaphore free tier limits SMS to 5/day
- `--no-verify-jwt` on Edge Functions is a security trade-off acceptable for demo purposes only
- AI assignment logic is load-balancing based — not trained on clinic-specific data

---

## Demo

**Repository:** https://github.com/Adniel-sys/medspa-ai

**Demo credentials (local setup):**
- Email: `admin@glowmedispa.ph`
- Password: `Demo@1234`

**Booking page:** `/book/glow-medispa-manila`
