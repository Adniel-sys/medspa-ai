-- ============================================================
-- Row Level Security Policies
-- ============================================================

-- Enable RLS on all tables
alter table businesses enable row level security;
alter table staff enable row level security;
alter table staff_availability enable row level security;
alter table services enable row level security;
alter table staff_services enable row level security;
alter table rooms enable row level security;
alter table clients enable row level security;
alter table appointments enable row level security;
alter table waitlist enable row level security;
alter table notifications_log enable row level security;

-- ============================================================
-- BUSINESSES
-- ============================================================
-- Owner can read/write their own business
create policy "businesses: owner full access"
  on businesses for all
  using (owner_id = auth.uid());

-- ============================================================
-- STAFF
-- ============================================================
-- Business owner sees all staff in their business
create policy "staff: owner full access"
  on staff for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

-- Staff user sees own row
create policy "staff: user reads own row"
  on staff for select
  using (user_id = auth.uid());

-- ============================================================
-- STAFF AVAILABILITY
-- ============================================================
create policy "staff_availability: owner access"
  on staff_availability for all
  using (
    staff_id in (
      select s.id from staff s
      join businesses b on s.business_id = b.id
      where b.owner_id = auth.uid()
    )
  );

create policy "staff_availability: staff reads own"
  on staff_availability for select
  using (
    staff_id in (select id from staff where user_id = auth.uid())
  );

-- ============================================================
-- SERVICES (public read for booking page)
-- ============================================================
create policy "services: public can read active"
  on services for select
  using (is_active = true);

create policy "services: owner full access"
  on services for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

-- ============================================================
-- STAFF_SERVICES
-- ============================================================
create policy "staff_services: owner access"
  on staff_services for all
  using (
    service_id in (
      select s.id from services s
      join businesses b on s.business_id = b.id
      where b.owner_id = auth.uid()
    )
  );

-- ============================================================
-- ROOMS
-- ============================================================
create policy "rooms: owner full access"
  on rooms for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

-- ============================================================
-- CLIENTS
-- ============================================================
-- Owner sees all clients in their business
create policy "clients: owner full access"
  on clients for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

-- Service role insert allowed for booking flow (handled in Edge Functions)

-- ============================================================
-- APPOINTMENTS
-- ============================================================
create policy "appointments: owner full access"
  on appointments for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

-- Staff can see their own appointments
create policy "appointments: staff sees own"
  on appointments for select
  using (
    staff_id in (select id from staff where user_id = auth.uid())
  );

-- Staff can update status on their own appointments
create policy "appointments: staff updates own"
  on appointments for update
  using (
    staff_id in (select id from staff where user_id = auth.uid())
  );

-- ============================================================
-- WAITLIST
-- ============================================================
create policy "waitlist: owner full access"
  on waitlist for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

-- ============================================================
-- NOTIFICATIONS LOG
-- ============================================================
create policy "notifications_log: owner select"
  on notifications_log for select
  using (
    appointment_id in (
      select a.id from appointments a
      join businesses b on a.business_id = b.id
      where b.owner_id = auth.uid()
    )
  );
