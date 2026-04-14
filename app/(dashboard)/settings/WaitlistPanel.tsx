'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Waitlist, Service, Client } from '@/types/database'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { Plus, Trash2, Clock } from 'lucide-react'

interface Props {
  businessId: string
  waitlist: Waitlist[]
  services: Service[]
  clients: Client[]
  pendingAppts: any[]
}

const statusConfig: Record<string, { label: string; class: string }> = {
  waiting:  { label: 'Waiting',  class: 'bg-yellow-100 text-yellow-700' },
  offered:  { label: 'Offered',  class: 'bg-blue-100 text-blue-700' },
  booked:   { label: 'Booked',   class: 'bg-green-100 text-green-700' },
  expired:  { label: 'Expired',  class: 'bg-slate-100 text-slate-500' },
}

const emptyForm = { client_id: '', service_id: '', preferred_date: '' }

export default function WaitlistPanel({ businessId, waitlist, services, clients, pendingAppts }: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  function handleClientChange(clientId: string) {
    const appt = pendingAppts.find((a: any) => a.client?.id === clientId)
    setForm(f => ({
      ...f,
      client_id: clientId,
      service_id: appt?.service_id || '',
      preferred_date: appt?.scheduled_at ? appt.scheduled_at.split('T')[0] : '',
    }))
  }

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('waitlist').insert({
      business_id: businessId,
      client_id: form.client_id,
      service_id: form.service_id,
      preferred_date: form.preferred_date,
      status: 'waiting',
    })
    setSaving(false)
    setShowForm(false)
    setForm(emptyForm)
    router.refresh()
  }

  async function handleDelete(w: Waitlist) {
    if (!window.confirm(`Remove this waitlist entry? This cannot be undone.`)) return
    const supabase = createClient()
    await supabase.from('waitlist').delete().eq('id', w.id)
    router.refresh()
  }

  const canSave = form.client_id && form.service_id && form.preferred_date

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{waitlist.length} entries</p>
        <Button size="sm" onClick={() => { setForm(emptyForm); setShowForm(true) }} className="bg-teal-600 hover:bg-teal-700">
          <Plus size={14} className="mr-1" /> Add to Waitlist
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4 border-teal-200 bg-teal-50/30">
          <CardContent className="p-4 space-y-3">
            <p className="font-medium text-sm text-slate-700">New Waitlist Entry</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Client *</Label>
                <select
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={form.client_id}
                  onChange={e => handleClientChange(e.target.value)}
                >
                  <option value="">Select a client...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.full_name} · {c.phone}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Service</Label>
                <Input
                  value={services.find(s => s.id === form.service_id)?.name || ''}
                  readOnly
                  disabled
                  placeholder="Auto-filled from appointment"
                  className="bg-slate-50 text-slate-500"
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Preferred Date</Label>
                <Input
                  type="date"
                  value={form.preferred_date}
                  readOnly
                  disabled
                  className="bg-slate-50 text-slate-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving || !canSave} className="bg-teal-600 hover:bg-teal-700">
                {saving ? 'Saving...' : 'Save'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {waitlist.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No waitlist entries yet.</p>
        ) : (
          waitlist.map((w) => {
            const sc = statusConfig[w.status] || statusConfig.waiting
            return (
              <Card key={w.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm">{(w.client as any)?.full_name || '—'}</p>
                    <p className="text-xs text-slate-400">{(w.service as any)?.name || '—'}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Clock size={11} />{w.preferred_date}</span>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${sc.class}`}>
                    {sc.label}
                  </span>
                  <button onClick={() => handleDelete(w)} className="text-slate-400 hover:text-red-500 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
