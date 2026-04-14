'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPhTime } from '@/lib/utils/datetime'
import { Zap } from 'lucide-react'

interface FeedItem {
  id: string
  client_name: string
  service_name: string
  status: string
  time: string
  assigned_by?: string
}

interface Props {
  businessId: string
}

export default function DashboardRealtimeFeed({ businessId }: Props) {
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel('appointments-feed')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          filter: `business_id=eq.${businessId}`,
        },
        async (payload) => {
          const record = payload.new as any
          if (!record?.id) return

          // Fetch enriched data
          const { data } = await supabase
            .from('appointments')
            .select('id, scheduled_at, status, assigned_by, client:client_id(full_name), service:service_id(name)')
            .eq('id', record.id)
            .single()

          if (data) {
            const item: FeedItem = {
              id: data.id,
              client_name: (data.client as any)?.full_name || 'Unknown',
              service_name: (data.service as any)?.name || 'Unknown',
              status: data.status,
              time: formatPhTime(data.scheduled_at),
              assigned_by: data.assigned_by,
            }

            setFeed((prev) => [item, ...prev.slice(0, 9)])
            setPulse(true)
            setTimeout(() => setPulse(false), 2000)
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [businessId])

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Zap size={16} className={`transition-colors ${pulse ? 'text-yellow-500' : 'text-slate-300'}`} />
          Live Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {feed.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <div className="h-2 w-2 rounded-full bg-teal-400 animate-pulse mx-auto mb-3" />
            <p className="text-sm">Waiting for activity...</p>
            <p className="text-xs mt-1">New bookings will appear here in real-time.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {feed.map((item, i) => (
              <div
                key={`${item.id}-${i}`}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-50 text-xs"
              >
                <div className="h-1.5 w-1.5 rounded-full bg-teal-400 mt-1.5 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-slate-700 truncate">{item.client_name}</p>
                  <p className="text-slate-400">{item.service_name} · {item.time}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="capitalize text-slate-500">{item.status}</span>
                    {item.assigned_by === 'ai' && (
                      <span className="bg-violet-50 text-violet-600 px-1.5 py-0.5 rounded font-medium">AI assigned</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
