import { createClient } from '@/lib/supabase/server'
import AppointmentsClient from './AppointmentsClient'

export default async function AppointmentsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: business } = await supabase
    .from('businesses')
    .select('id')
    .eq('owner_id', user!.id)
    .single()

  if (!business) return <div className="p-8 text-slate-500">No business found.</div>

  const [{ data: appointments }, { data: staff }, { data: services }] = await Promise.all([
    supabase
      .from('appointments')
      .select(`
        id, scheduled_at, ends_at, status, assigned_by, ai_assignment_reason, notes,
        staff_id, service_id,
        client:client_id(full_name, phone, email),
        service:service_id(name, duration_minutes, price),
        staff:staff_id(full_name, color_hex),
        room:room_id(name)
      `)
      .eq('business_id', business.id)
      .order('scheduled_at', { ascending: false })
      .limit(100),
    supabase
      .from('staff')
      .select('id, full_name')
      .eq('business_id', business.id)
      .eq('is_active', true)
      .order('full_name'),
    supabase
      .from('services')
      .select('id, name')
      .eq('business_id', business.id)
      .eq('is_active', true)
      .order('name'),
  ])

  return (
    <AppointmentsClient
      appointments={appointments || []}
      staff={staff || []}
      services={services || []}
    />
  )
}
