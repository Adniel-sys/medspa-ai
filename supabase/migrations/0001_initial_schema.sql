-- ============================================================
-- AI Appointment System — Initial Schema
-- ============================================================

-- ============================================================
-- BUSINESSES
-- ============================================================
create table businesses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  phone       text,
  address     text,
  timezone    text not null default 'Asia/Manila',
  logo_url    text,
  owner_id    uuid references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- STAFF
-- ============================================================
create table staff (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  user_id      uuid references auth.users(id) on delete set null,
  full_name    text not null,
  email        text,
  phone        text,
  role         text not null default 'staff' check (role in ('admin', 'staff')),
  color_hex    text not null default '#0f766e',
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- STAFF AVAILABILITY (weekly schedule)
-- ============================================================
create table staff_availability (
  id           uuid primary key default gen_random_uuid(),
  staff_id     uuid not null references staff(id) on delete cascade,
  day_of_week  int not null check (day_of_week between 0 and 6),  -- 0=Sunday
  start_time   time not null,
  end_time     time not null,
  is_available boolean not null default true,
  unique (staff_id, day_of_week)
);

-- ============================================================
-- SERVICES
-- ============================================================
create table services (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references businesses(id) on delete cascade,
  name                 text not null,
  description          text,
  duration_minutes     int not null default 60,
  price                numeric(10, 2) not null default 0,
  room_type_required   text not null default 'general',
  is_active            boolean not null default true
);

-- ============================================================
-- STAFF <-> SERVICES (which staff can perform which service)
-- ============================================================
create table staff_services (
  staff_id    uuid not null references staff(id) on delete cascade,
  service_id  uuid not null references services(id) on delete cascade,
  primary key (staff_id, service_id)
);

-- ============================================================
-- ROOMS
-- ============================================================
create table rooms (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  name         text not null,
  room_type    text not null,
  capacity     int not null default 1,
  is_active    boolean not null default true
);

-- ============================================================
-- CLIENTS
-- ============================================================
create table clients (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  full_name     text not null,
  email         text,
  phone         text not null,
  notes         text,
  visit_count   int not null default 0,
  last_visit_at timestamptz,
  created_at    timestamptz not null default now(),
  unique (business_id, phone)
);

-- ============================================================
-- APPOINTMENTS
-- ============================================================
create table appointments (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references businesses(id) on delete cascade,
  client_id             uuid not null references clients(id) on delete restrict,
  service_id            uuid not null references services(id) on delete restrict,
  staff_id              uuid references staff(id) on delete set null,
  room_id               uuid references rooms(id) on delete set null,
  status                text not null default 'pending'
                          check (status in ('pending','confirmed','in_progress','completed','cancelled','no_show')),
  scheduled_at          timestamptz not null,
  ends_at               timestamptz not null,
  notes                 text,
  assigned_by           text check (assigned_by in ('ai', 'manual', 'fallback')),
  ai_assignment_reason  text,
  cancellation_reason   text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger appointments_updated_at
  before update on appointments
  for each row execute function update_updated_at();

-- ============================================================
-- WAITLIST
-- ============================================================
create table waitlist (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references businesses(id) on delete cascade,
  client_id            uuid not null references clients(id) on delete cascade,
  service_id           uuid not null references services(id) on delete cascade,
  preferred_date       date not null,
  preferred_time_start time,
  preferred_time_end   time,
  status               text not null default 'waiting'
                         check (status in ('waiting', 'offered', 'booked', 'expired')),
  notified_at          timestamptz,
  created_at           timestamptz not null default now()
);

-- ============================================================
-- NOTIFICATIONS LOG
-- ============================================================
create table notifications_log (
  id                uuid primary key default gen_random_uuid(),
  appointment_id    uuid references appointments(id) on delete set null,
  type              text not null
                      check (type in ('confirmation','reminder_24h','reminder_1h','followup','cancellation','waitlist_offer')),
  channel           text not null check (channel in ('email', 'sms')),
  recipient         text not null,
  status            text not null default 'pending' check (status in ('sent','failed','pending')),
  provider_response jsonb,
  sent_at           timestamptz
);

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_appointments_business_id on appointments(business_id);
create index idx_appointments_scheduled_at on appointments(scheduled_at);
create index idx_appointments_staff_id on appointments(staff_id);
create index idx_appointments_status on appointments(status);
create index idx_clients_business_phone on clients(business_id, phone);
create index idx_staff_business_id on staff(business_id);
create index idx_waitlist_business_service on waitlist(business_id, service_id);
