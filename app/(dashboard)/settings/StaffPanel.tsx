'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Staff } from '@/types/database'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { Plus, Pencil, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react'

const COLORS = ['#0f766e', '#7c3aed', '#0284c7', '#dc2626', '#d97706', '#16a34a']

interface Props {
  businessId: string
  staff: Staff[]
}

export default function StaffPanel({ businessId, staff }: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Staff | null>(null)
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', role: 'staff' as 'admin' | 'staff', color_hex: '#0f766e' })
  const [saving, setSaving] = useState(false)

  function openNew() { setEditing(null); setForm({ full_name: '', email: '', phone: '', role: 'staff', color_hex: '#0f766e' }); setShowForm(true) }
  function openEdit(s: Staff) { setEditing(s); setForm({ full_name: s.full_name, email: s.email || '', phone: s.phone || '', role: s.role, color_hex: s.color_hex }); setShowForm(true) }

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    if (editing) {
      await supabase.from('staff').update(form).eq('id', editing.id)
    } else {
      await supabase.from('staff').insert({ ...form, business_id: businessId })
    }
    setSaving(false)
    setShowForm(false)
    router.refresh()
  }

  async function toggleActive(s: Staff) {
    const supabase = createClient()
    await supabase.from('staff').update({ is_active: !s.is_active }).eq('id', s.id)
    router.refresh()
  }

  async function handleDelete(s: Staff) {
    if (!window.confirm(`Delete "${s.full_name}"? This cannot be undone.`)) return
    const supabase = createClient()
    await supabase.from('staff').delete().eq('id', s.id)
    router.refresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{staff.length} staff members</p>
        <Button size="sm" onClick={openNew} className="bg-teal-600 hover:bg-teal-700">
          <Plus size={14} className="mr-1" /> Add Staff
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4 border-teal-200 bg-teal-50/30">
          <CardContent className="p-4 space-y-3">
            <p className="font-medium text-sm text-slate-700">{editing ? 'Edit Staff' : 'New Staff Member'}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Full Name *</Label>
                <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Dr. Maria Santos" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="maria@clinic.ph" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Phone</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="09171234567" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Role</Label>
                <select
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value as any }))}
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Calendar Color</Label>
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button
                    key={c}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${form.color_hex === c ? 'border-slate-700 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setForm(f => ({ ...f, color_hex: c }))}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving || !form.full_name} className="bg-teal-600 hover:bg-teal-700">
                {saving ? 'Saving...' : 'Save'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {staff.map((s) => (
          <Card key={s.id} className={!s.is_active ? 'opacity-50' : ''}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0"
                style={{ backgroundColor: s.color_hex }}
              >
                {s.full_name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{s.full_name}</p>
                <p className="text-xs text-slate-400">{s.email || s.phone || '—'}</p>
              </div>
              <Badge variant="outline" className="capitalize text-xs">{s.role}</Badge>
              <button onClick={() => toggleActive(s)} className="text-slate-400 hover:text-teal-600 transition-colors">
                {s.is_active ? <ToggleRight size={20} className="text-teal-500" /> : <ToggleLeft size={20} />}
              </button>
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
