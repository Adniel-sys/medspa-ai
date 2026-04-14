import { createClient } from '@/lib/supabase/server'
import { formatPhDate, formatPhTime } from '@/lib/utils/datetime'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CalendarDays, Users, AlertTriangle, TrendingUp } from 'lucide-react'
import { startOfDay, endOfDay, format } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import DashboardRealtimeFeed from './DashboardRealtimeFeed'

const PH_TZ = 'Asia/Manila'

export default async function DashboardPage() {
  const supabase = await createClient()

  // Get the business for this user
  const { data: { user } } = await supabase.auth.getUser()
  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, slug')
    .eq('owner_id', user!.id)
    .single()

  if (!business) {
    return (
      <div className="p-8">
        <p className="text-slate-500">No business found. Please complete setup.</p>
      </div>
    )
  }

  // Today in PH time
  const nowPH = toZonedTime(new Date(), PH_TZ)
  const todayStart = startOfDay(nowPH)
  const todayEnd = endOfDay(nowPH)
  const todayStartISO = todayStart.toISOString()
  const todayEndISO = todayEnd.toISOString()

  // Fetch today's appointments
  const { data: todayAppointments } = await supabase
    .from('appointments')
    .select(`
      id, scheduled_at, ends_at, status, assigned_by,
      client:client_id(full_name, phone),
      service:service_id(name, duration_minutes, price),
      staff:staff_id(full_name, color_hex)
    `)
    .eq('business_id', business.id)
    .gte('scheduled_at', todayStartISO)
    .lte('scheduled_at', todayEndISO)
    .not('status', 'in', '("cancelled","no_show")')
    .order('scheduled_at')

  // KPI: total active clients
  const { count: totalClients } = await supabase
    .from('clients')
    .select('id', { count: 'exact', head: true })
    .eq('business_id', business.id)

  // KPI: revenue this month
  const firstOfMonth = format(new Date(nowPH.getFullYear(), nowPH.getMonth(), 1), "yyyy-MM-dd'T'HH:mm:ssxxx")
  const { data: monthAppointments } = await supabase
    .from('appointments')
    .select('service:service_id(price)')
    .eq('business_id', business.id)
    .eq('status', 'completed')
    .gte('scheduled_at', firstOfMonth)

  const monthRevenue = (monthAppointments || []).reduce((sum, a) => {
    const svc = a.service as any
    return sum + (svc?.price || 0)
  }, 0)

  // KPI: upcoming this week (confirmed + in_progress only, next 7 days)
  const weekEnd = endOfDay(toZonedTime(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), PH_TZ))
  const weekEndISO = weekEnd.toISOString()

  const { count: weekCount } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('business_id', business.id)
    .gte('scheduled_at', todayStartISO)
    .lte('scheduled_at', weekEndISO)
    .in('status', ['confirmed', 'in_progress'])

  const appts = todayAppointments || []
  const statusColor: Record<string, string> = {
    confirmed: 'bg-blue-100 text-blue-700',
    pending: 'bg-yellow-100 text-yellow-700',
    in_progress: 'bg-teal-100 text-teal-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
    no_show: 'bg-slate-100 text-slate-500',
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500">{format(nowPH, 'EEEE, MMMM d, yyyy')} · {business.name}</p>
        </div>
        <a
          href={`/book/${business.slug}`}
          target="_blank"
          className="text-xs text-teal-600 border border-teal-200 px-3 py-1.5 rounded-lg hover:bg-teal-50 transition-colors"
        >
          View Booking Page ↗
        </a>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Today's Bookings</p>
              <CalendarDays size={16} className="text-teal-500" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{appts.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Total Clients</p>
              <Users size={16} className="text-purple-500" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{totalClients ?? 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">This Week</p>
              <AlertTriangle size={16} className="text-amber-500" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{weekCount ?? 0}</p>
            <p className="text-xs text-slate-400 mt-0.5">upcoming appts</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Revenue (Month)</p>
              <TrendingUp size={16} className="text-green-500" />
            </div>
            <p className="text-3xl font-bold text-slate-800">₱{monthRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's schedule */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Today's Schedule</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {appts.length === 0 ? (
                <div className="px-6 py-10 text-center text-slate-400">
                  <CalendarDays size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No appointments today.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {appts.map((appt: any) => (
                    <div key={appt.id} className="px-6 py-3.5 flex items-center gap-4">
                      <div className="text-right shrink-0 w-16">
                        <p className="text-sm font-semibold text-slate-700">{formatPhTime(appt.scheduled_at)}</p>
                      </div>
                      <div
                        className="w-0.5 h-10 rounded-full shrink-0"
                        style={{ backgroundColor: appt.staff?.color_hex || '#0f766e' }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 text-sm truncate">{appt.client?.full_name}</p>
                        <p className="text-xs text-slate-500">{appt.service?.name} · {appt.staff?.full_name || 'Unassigned'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {appt.assigned_by === 'ai' && (
                          <span className="text-xs bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full font-medium">AI</span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusColor[appt.status] || 'bg-slate-100 text-slate-500'}`}>
                          {appt.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Realtime feed */}
        <div>
          <DashboardRealtimeFeed businessId={business.id} />
        </div>
      </div>
    </div>
  )
}
