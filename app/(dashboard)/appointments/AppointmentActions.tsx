'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const STATUS_TRANSITIONS: Record<string, { label: string; next: string }[]> = {
  pending:     [{ label: 'Confirm', next: 'confirmed' }, { label: 'Cancel', next: 'cancelled' }],
  confirmed:   [{ label: 'Start', next: 'in_progress' }, { label: 'Cancel', next: 'cancelled' }, { label: 'No Show', next: 'no_show' }],
  in_progress: [{ label: 'Complete', next: 'completed' }, { label: 'Cancel', next: 'cancelled' }],
  completed:   [],
  cancelled:   [],
  no_show:     [],
}

const TOAST_MESSAGES: Record<string, { message: string; type: 'success' | 'error' | 'info' }> = {
  confirmed:   { message: 'Appointment confirmed', type: 'success' },
  cancelled:   { message: 'Appointment cancelled', type: 'error' },
  in_progress: { message: 'Appointment started', type: 'info' },
  completed:   { message: 'Appointment completed', type: 'success' },
  no_show:     { message: 'Marked as no show', type: 'info' },
}

interface Props {
  appointmentId: string
  currentStatus: string
}

export default function AppointmentActions({ appointmentId, currentStatus }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const transitions = STATUS_TRANSITIONS[currentStatus] || []

  if (transitions.length === 0) return null

  async function updateStatus(next: string) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('appointments')
      .update({ status: next })
      .eq('id', appointmentId)

    if (error) {
      toast.error('Failed to update appointment')
    } else {
      const t = TOAST_MESSAGES[next]
      if (t?.type === 'success') toast.success(t.message)
      else if (t?.type === 'error') toast.error(t.message)
      else if (t?.type === 'info') toast.info(t.message)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={loading}
        className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent disabled:opacity-50"
      >
        <MoreHorizontal size={15} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {transitions.map(({ label, next }) => (
          <DropdownMenuItem key={next} onClick={() => updateStatus(next)}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
