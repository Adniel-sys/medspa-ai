import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'

export default function AppointmentsLoading() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-32" />
        </div>
      </div>

      <Skeleton className="h-4 w-36" />

      <Card>
        <CardContent className="p-0">
          {/* Table header */}
          <div className="grid grid-cols-5 gap-4 px-4 py-3 border-b">
            {['Client', 'Service', 'Date & Time', 'Staff / Room', 'Status'].map((col) => (
              <Skeleton key={col} className="h-4 w-20" />
            ))}
          </div>
          {/* Table rows */}
          {[...Array(8)].map((_, i) => (
            <div key={i} className="grid grid-cols-5 gap-4 px-4 py-3 border-b last:border-0">
              <div className="space-y-1">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-4 w-24 self-center" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-20 self-center" />
              <Skeleton className="h-6 w-20 rounded-full self-center" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
