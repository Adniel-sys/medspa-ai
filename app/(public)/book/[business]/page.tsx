import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Home } from 'lucide-react'
import BookingWizard from './BookingWizard'

interface Props {
  params: Promise<{ business: string }>
}

export default async function BookingPage({ params }: Props) {
  const { business: slug } = await params
  const supabase = await createClient()

  const { data: businessData } = await supabase
    .from('businesses')
    .select('id, name, slug, phone, address, logo_url')
    .eq('slug', slug)
    .single()

  if (!businessData) notFound()

  const { data: services } = await supabase
    .from('services')
    .select('*')
    .eq('business_id', businessData.id)
    .eq('is_active', true)
    .order('name')

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-slate-50">
      <header className="bg-white border-b border-slate-100 py-4 px-4 sm:px-6 flex items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-teal-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
          {businessData.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-800 text-sm truncate">{businessData.name}</p>
          {businessData.address && (
            <p className="text-xs text-slate-400 truncate">{businessData.address}</p>
          )}
        </div>
        <Link
          href="/dashboard"
          className="shrink-0 flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-600 transition-colors"
        >
          <Home size={14} />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <BookingWizard
          business={{ id: businessData.id, name: businessData.name, slug: businessData.slug }}
          services={services || []}
        />
      </main>
    </div>
  )
}
