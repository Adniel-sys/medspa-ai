'use client'

import { useMemo, useState } from 'react'
import { formatPhDate, formatPhTime } from '@/lib/utils/datetime'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import AppointmentActions from './AppointmentActions'

const PAGE_SIZE = 10

const statusConfig: Record<string, { label: string; class: string }> = {
  pending:     { label: 'Pending',     class: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  confirmed:   { label: 'Confirmed',   class: 'bg-blue-100 text-blue-700 border-blue-200' },
  in_progress: { label: 'In Progress', class: 'bg-teal-100 text-teal-700 border-teal-200' },
  completed:   { label: 'Completed',   class: 'bg-green-100 text-green-700 border-green-200' },
  cancelled:   { label: 'Cancelled',   class: 'bg-red-100 text-red-700 border-red-200' },
  no_show:     { label: 'No Show',     class: 'bg-slate-100 text-slate-500 border-slate-200' },
}

interface Staff { id: string; full_name: string }
interface Service { id: string; name: string }

interface Props {
  appointments: any[]
  staff: Staff[]
  services: Service[]
}

export default function AppointmentsClient({ appointments, staff, services }: Props) {
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterStaffId, setFilterStaffId] = useState('all')
  const [filterServiceId, setFilterServiceId] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const isFiltered = filterStatus !== 'all' || filterStaffId !== 'all' || filterServiceId !== 'all' || searchQuery !== ''

  const filtered = useMemo(() =>
    appointments
      .filter(a => searchQuery === '' || a.client?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))
      .filter(a => filterStatus === 'all' || a.status === filterStatus)
      .filter(a => filterStaffId === 'all' || a.staff_id === filterStaffId)
      .filter(a => filterServiceId === 'all' || a.service_id === filterServiceId),
    [appointments, searchQuery, filterStatus, filterStaffId, filterServiceId]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function clearFilters() {
    setFilterStatus('all')
    setFilterStaffId('all')
    setFilterServiceId('all')
    setSearchQuery('')
    setPage(1)
  }

  function handleFilterChange(setter: (v: string) => void) {
    return (v: string | null) => { setter(v ?? 'all'); setPage(1) }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Appointments</h1>
          <p className="text-sm text-slate-500">
            {isFiltered ? `${filtered.length} of ${appointments.length} records` : `${appointments.length} total records`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setPage(1) }}
              placeholder="Search client..."
              className="pl-8 h-8 text-xs w-44"
            />
          </div>

          <Select value={filterStatus} onValueChange={handleFilterChange(setFilterStatus)}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue>
                {filterStatus === 'all' ? 'All Statuses' : (statusConfig[filterStatus]?.label ?? 'All Statuses')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(statusConfig).map(([value, { label }]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterStaffId} onValueChange={handleFilterChange(setFilterStaffId)}>
            <SelectTrigger className="w-40 h-8 text-xs">
              <SelectValue>
                {filterStaffId === 'all' ? 'All Staff' : (staff.find(s => s.id === filterStaffId)?.full_name ?? 'All Staff')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              {staff.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterServiceId} onValueChange={handleFilterChange(setFilterServiceId)}>
            <SelectTrigger className="w-40 h-8 text-xs">
              <SelectValue>
                {filterServiceId === 'all' ? 'All Services' : (services.find(s => s.id === filterServiceId)?.name ?? 'All Services')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Services</SelectItem>
              {services.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isFiltered && (
            <Button variant="ghost" size="sm" className="h-8 text-xs text-slate-500" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Client</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Service</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Date & Time</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Staff / Room</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">AI</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-sm">
                      No appointments match the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginated.map((appt: any) => {
                    const sc = statusConfig[appt.status] || { label: appt.status, class: 'bg-slate-100 text-slate-500' }
                    return (
                      <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800">{appt.client?.full_name}</p>
                          <p className="text-xs text-slate-400">{appt.client?.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-700">{appt.service?.name}</p>
                          <p className="text-xs text-slate-400">{appt.service?.duration_minutes} min · ₱{appt.service?.price?.toLocaleString()}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-700">{formatPhDate(appt.scheduled_at)}</p>
                          <p className="text-xs text-slate-400">{formatPhTime(appt.scheduled_at)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {appt.staff?.color_hex && (
                              <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: appt.staff.color_hex }} />
                            )}
                            <p className="text-slate-700 text-xs">{appt.staff?.full_name || '—'}</p>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{appt.room?.name || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${sc.class}`}>
                            {sc.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {appt.assigned_by === 'ai' && (
                            <span
                              className="text-xs bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full font-medium cursor-help"
                              title={appt.ai_assignment_reason || 'AI assigned'}
                            >
                              AI ✦
                            </span>
                          )}
                          {appt.assigned_by === 'fallback' && (
                            <span className="text-xs bg-orange-50 text-orange-500 px-2 py-0.5 rounded-full font-medium">
                              Fallback
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <AppointmentActions appointmentId={appt.id} currentStatus={appt.status} />
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-slate-500">
          <p>Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
              Previous
            </Button>
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
