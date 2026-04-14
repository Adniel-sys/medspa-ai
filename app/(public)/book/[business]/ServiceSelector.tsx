'use client'

import { Service } from '@/types/database'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, PhilippinePeso } from 'lucide-react'

interface Props {
  services: Service[]
  selected: Service | null
  onSelect: (service: Service) => void
}

const SERVICE_ICONS: Record<string, string> = {
  facial_room: '✨',
  laser_room: '⚡',
  general: '🌿',
}

export default function ServiceSelector({ services, selected, onSelect }: Props) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-slate-800 mb-1">Choose a Service</h2>
      <p className="text-sm text-slate-500 mb-5">Select the treatment you'd like to book.</p>

      <div className="grid gap-3">
        {services.map((service) => (
          <Card
            key={service.id}
            className={`cursor-pointer transition-all border-2 hover:border-teal-400 hover:shadow-md
              ${selected?.id === service.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200'}`}
            onClick={() => onSelect(service)}
          >
            <CardContent className="p-4 flex items-start gap-4">
              <div className="text-2xl mt-0.5">
                {SERVICE_ICONS[service.room_type_required] || '🌸'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-800">{service.name}</p>
                  <Badge variant="secondary" className="shrink-0 text-teal-700 bg-teal-50">
                    ₱{service.price.toLocaleString()}
                  </Badge>
                </div>
                {service.description && (
                  <p className="text-sm text-slate-500 mt-0.5">{service.description}</p>
                )}
                <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
                  <Clock size={12} />
                  <span>{service.duration_minutes} min</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
