import { createClient } from '@/lib/supabase/server'
import { subDays, format, startOfDay, endOfDay } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import AnalyticsClient from './AnalyticsClient'

const PH_TZ = 'Asia/Manila'

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: business } = await supabase
    .from('businesses')
    .select('id, name')
    .eq('owner_id', user!.id)
    .single()

  if (!business) return <div className="p-8 text-slate-500">No business found.</div>

  const nowPH = toZonedTime(new Date(), PH_TZ)
  const thirtyDaysAgo = startOfDay(subDays(nowPH, 29)).toISOString()

  // Fetch last 30 days of appointments with service price + name
  const { data: appointments } = await supabase
    .from('appointments')
    .select('scheduled_at, status, service:service_id(name, price), staff:staff_id(full_name)')
    .eq('business_id', business.id)
    .gte('scheduled_at', thirtyDaysAgo)
    .not('status', 'in', '("cancelled","no_show")')
    .order('scheduled_at')

  const appts = appointments || []

  // Build daily appointments + revenue (last 30 days)
  const dailyMap: Record<string, { date: string; bookings: number; revenue: number }> = {}
  for (let i = 29; i >= 0; i--) {
    const d = format(subDays(nowPH, i), 'MMM d')
    dailyMap[d] = { date: d, bookings: 0, revenue: 0 }
  }

  appts.forEach((a: any) => {
    const d = format(toZonedTime(new Date(a.scheduled_at), PH_TZ), 'MMM d')
    if (dailyMap[d]) {
      dailyMap[d].bookings += 1
      if (a.status === 'completed') {
        dailyMap[d].revenue += a.service?.price || 0
      }
    }
  })

  const dailyData = Object.values(dailyMap)

  // Popular services
  const serviceMap: Record<string, number> = {}
  appts.forEach((a: any) => {
    const name = a.service?.name || 'Unknown'
    serviceMap[name] = (serviceMap[name] || 0) + 1
  })
  const serviceData = Object.entries(serviceMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  // Staff utilization (appointment count per staff)
  const staffMap: Record<string, number> = {}
  appts.forEach((a: any) => {
    const name = a.staff?.full_name || 'Unassigned'
    staffMap[name] = (staffMap[name] || 0) + 1
  })
  const staffData = Object.entries(staffMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  // Summary KPIs
  const totalBookings = appts.length
  const totalRevenue = appts
    .filter((a: any) => a.status === 'completed')
    .reduce((sum: number, a: any) => sum + (a.service?.price || 0), 0)
  const completedCount = appts.filter((a: any) => a.status === 'completed').length
  const completionRate = totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0

  return (
    <AnalyticsClient
      dailyData={dailyData}
      serviceData={serviceData}
      staffData={staffData}
      totalBookings={totalBookings}
      totalRevenue={totalRevenue}
      completionRate={completionRate}
      completedCount={completedCount}
    />
  )
}
