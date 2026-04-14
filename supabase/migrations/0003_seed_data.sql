-- ============================================================
-- Seed Data — Demo Clinic: Glow Medispa Manila
-- Run AFTER creating the auth user manually in Supabase dashboard
-- Replace 'OWNER_USER_ID' with the actual auth.users UUID
-- ============================================================

-- Demo credentials (create in Supabase Auth dashboard):
--   Admin:  admin@glowmedispa.ph  / Demo@1234
--   Staff:  staff@glowmedispa.ph  / Demo@1234

-- To run: replace OWNER_UUID below with real user UUID after creating in Supabase Auth

do $$
declare
  v_business_id   uuid := gen_random_uuid();
  v_owner_id      uuid := 'c6a00f64-59e3-48af-acec-0f42e37d2dcb';
  v_staff1_id     uuid := gen_random_uuid();
  v_staff2_id     uuid := gen_random_uuid();
  v_staff3_id     uuid := gen_random_uuid();
  v_svc_facial_id uuid := gen_random_uuid();
  v_svc_laser_id  uuid := gen_random_uuid();
  v_svc_botox_id  uuid := gen_random_uuid();
  v_svc_massage_id uuid := gen_random_uuid();
  v_room1_id      uuid := gen_random_uuid();
  v_room2_id      uuid := gen_random_uuid();
  v_room3_id      uuid := gen_random_uuid();
begin

  -- Business
  insert into businesses (id, name, slug, phone, address, timezone, owner_id)
  values (
    v_business_id,
    'Glow Medispa Manila',
    'glow-medispa-manila',
    '09171234567',
    '123 Bonifacio High Street, BGC, Taguig City',
    'Asia/Manila',
    v_owner_id
  );

  -- Rooms
  insert into rooms (id, business_id, name, room_type) values
    (v_room1_id, v_business_id, 'Laser Suite A', 'laser_room'),
    (v_room2_id, v_business_id, 'Facial Room 1', 'facial_room'),
    (v_room3_id, v_business_id, 'Relaxation Room', 'general');

  -- Services
  insert into services (id, business_id, name, description, duration_minutes, price, room_type_required) values
    (v_svc_facial_id,  v_business_id, 'HydraFacial',      'Deep cleansing + hydration treatment',  60,  2500, 'facial_room'),
    (v_svc_laser_id,   v_business_id, 'Laser Hair Removal','Full body laser hair removal session',  90,  4500, 'laser_room'),
    (v_svc_botox_id,   v_business_id, 'Botox Treatment',  'Anti-aging botox injection treatment',  45,  8000, 'facial_room'),
    (v_svc_massage_id, v_business_id, 'Swedish Massage',  'Full body relaxation massage',          60,  1800, 'general');

  -- Staff
  insert into staff (id, business_id, full_name, email, phone, role, color_hex) values
    (v_staff1_id, v_business_id, 'Dra. Maria Santos',  'maria@glowmedispa.ph', '09181234567', 'admin', '#0f766e'),
    (v_staff2_id, v_business_id, 'Ana Reyes',          'ana@glowmedispa.ph',   '09191234567', 'staff', '#7c3aed'),
    (v_staff3_id, v_business_id, 'Carlo Cruz',         'carlo@glowmedispa.ph', '09201234567', 'staff', '#0284c7');

  -- Staff availability (Mon-Fri 9AM-6PM for all)
  insert into staff_availability (staff_id, day_of_week, start_time, end_time) values
    (v_staff1_id, 1, '09:00', '18:00'), (v_staff1_id, 2, '09:00', '18:00'),
    (v_staff1_id, 3, '09:00', '18:00'), (v_staff1_id, 4, '09:00', '18:00'),
    (v_staff1_id, 5, '09:00', '18:00'),
    (v_staff2_id, 1, '09:00', '18:00'), (v_staff2_id, 2, '09:00', '18:00'),
    (v_staff2_id, 3, '09:00', '18:00'), (v_staff2_id, 4, '09:00', '18:00'),
    (v_staff2_id, 5, '09:00', '18:00'), (v_staff2_id, 6, '09:00', '14:00'),
    (v_staff3_id, 1, '10:00', '19:00'), (v_staff3_id, 2, '10:00', '19:00'),
    (v_staff3_id, 3, '10:00', '19:00'), (v_staff3_id, 4, '10:00', '19:00'),
    (v_staff3_id, 5, '10:00', '19:00');

  -- Staff-service mapping
  insert into staff_services (staff_id, service_id) values
    (v_staff1_id, v_svc_facial_id), (v_staff1_id, v_svc_botox_id), (v_staff1_id, v_svc_laser_id),
    (v_staff2_id, v_svc_facial_id), (v_staff2_id, v_svc_massage_id), (v_staff2_id, v_svc_laser_id),
    (v_staff3_id, v_svc_massage_id), (v_staff3_id, v_svc_facial_id);

  -- Sample clients
  insert into clients (business_id, full_name, email, phone, visit_count, notes) values
    (v_business_id, 'Isabel Lim',     'isabel@example.com',  '09281234567', 4, 'Prefers Ana as therapist. Sensitive skin.'),
    (v_business_id, 'Grace Tan',      'grace@example.com',   '09291234567', 2, 'First-timer for laser, nervous — needs reassurance.'),
    (v_business_id, 'Miguel Torres',  'miguel@example.com',  '09301234567', 1, null),
    (v_business_id, 'Sofia Villanueva','sofia@example.com',  '09311234567', 7, 'VIP client. Prefers morning slots.'),
    (v_business_id, 'Rico Navarro',   'rico@example.com',    '09321234567', 3, null);

end $$;
