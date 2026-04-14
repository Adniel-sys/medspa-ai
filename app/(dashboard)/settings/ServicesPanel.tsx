'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Service } from '@/types/database'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { Plus, Pencil, Trash2, Clock } from 'lucide-react'

const ROOM_TYPES = ['facial_room', 'laser_room', 'general']

interface Props {
  businessId: string
  services: Service[]
}

const emptyForm = { name: '', description: '', duration_minutes: 60, price: 0, room_type_required: 'general', is_active: true }

export default function ServicesPanel({ businessId, services }: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  function openNew() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(s: Service) {
    setEditing(s)
    setForm({ name: s.name, description: s.description || '', duration_minutes: s.duration_minutes, price: s.price, room_type_required: s.room_type_required, is_active: s.is_active })
    setShowForm(true)
  }

  async function handleDelete(s: Service) {
    if (!window.confirm(`Delete "${s.name}"? This cannot be undone.`)) return
    const supabase = createClient()
    await supabase.from('services').delete().eq('id', s.id)
    router.refresh()
  }

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    if (editing) {
      await supabase.from('services').update(form).eq('id', editing.id)
    } else {
      await supabase.from('services').insert({ ...form, business_id: businessId })
    }
    setSaving(false)
    setShowForm(false)
    router.refresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{services.length} services</p>
        <Button size="sm" onClick={openNew} className="bg-teal-600 hover:bg-teal-700">
          <Plus size={14} className="mr-1" /> Add Service
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4 border-teal-200 bg-teal-50/30">
          <CardContent className="p-4 space-y-3">
            <p className="font-medium text-sm text-slate-700">{editing ? 'Edit Service' : 'New Service'}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Service Name *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="HydraFacial" />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Description</Label>
                <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description..." />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Duration (minutes)</Label>
                <Input type="number" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} min={15} step={15} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Price (₱)</Label>
                <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} min={0} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Room Type Required</Label>
                <select className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={form.room_type_required} onChange={e => setForm(f => ({ ...f, room_type_required: e.target.value }))}>
                  {ROOM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving || !form.name} className="bg-teal-600 hover:bg-teal-700">{saving ? 'Saving...' : 'Save'}</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {services.map((s) => (
          <Card key={s.id} className={!s.is_active ? 'opacity-50' : ''}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{s.name}</p>
                <p className="text-xs text-slate-400">{s.description}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Clock size={11} />{s.duration_minutes} min</span>
                  <span>₱{s.price.toLocaleString()}</span>
                  <span className="bg-slate-100 px-1.5 py-0.5 rounded">{s.room_type_required}</span>
                </div>
              </div>
              <button onClick={() => openEdit(s)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <Pencil size={15} />
              </button>
              <button onClick={() => handleDelete(s)} className="text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 size={15} />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
