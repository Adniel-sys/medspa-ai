'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Room } from '@/types/database'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { Plus, Pencil, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react'

const ROOM_TYPES = ['facial_room', 'laser_room', 'general']

interface Props {
  businessId: string
  rooms: Room[]
}

const emptyForm = { name: '', room_type: 'general', capacity: 1, is_active: true }

export default function RoomsPanel({ businessId, rooms }: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  function openNew() { setEditing(null); setForm(emptyForm); setShowForm(true) }
  function openEdit(r: Room) {
    setEditing(r)
    setForm({ name: r.name, room_type: r.room_type, capacity: r.capacity, is_active: r.is_active })
    setShowForm(true)
  }

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    if (editing) {
      await supabase.from('rooms').update(form).eq('id', editing.id)
    } else {
      await supabase.from('rooms').insert({ ...form, business_id: businessId })
    }
    setSaving(false)
    setShowForm(false)
    router.refresh()
  }

  async function toggleActive(r: Room) {
    const supabase = createClient()
    await supabase.from('rooms').update({ is_active: !r.is_active }).eq('id', r.id)
    router.refresh()
  }

  async function handleDelete(r: Room) {
    if (!window.confirm(`Delete "${r.name}"? This cannot be undone.`)) return
    const supabase = createClient()
    await supabase.from('rooms').delete().eq('id', r.id)
    router.refresh()
  }

  const roomTypeLabel: Record<string, string> = {
    facial_room: 'Facial Room ✨',
    laser_room: 'Laser Suite ⚡',
    general: 'General Room 🌿',
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{rooms.length} rooms</p>
        <Button size="sm" onClick={openNew} className="bg-teal-600 hover:bg-teal-700">
          <Plus size={14} className="mr-1" /> Add Room
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4 border-teal-200 bg-teal-50/30">
          <CardContent className="p-4 space-y-3">
            <p className="font-medium text-sm text-slate-700">{editing ? 'Edit Room' : 'New Room'}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Room Name *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Laser Suite A" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Room Type</Label>
                <select className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={form.room_type} onChange={e => setForm(f => ({ ...f, room_type: e.target.value }))}>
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
        {rooms.map((r) => (
          <Card key={r.id} className={!r.is_active ? 'opacity-50' : ''}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{r.name}</p>
                <p className="text-xs text-slate-400">{roomTypeLabel[r.room_type] || r.room_type}</p>
              </div>
              <button onClick={() => toggleActive(r)} className="text-slate-400 hover:text-teal-600 transition-colors">
                {r.is_active ? <ToggleRight size={20} className="text-teal-500" /> : <ToggleLeft size={20} />}
              </button>
              <button onClick={() => openEdit(r)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <Pencil size={15} />
              </button>
              <button onClick={() => handleDelete(r)} className="text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 size={15} />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
