import { createClient } from '@/lib/supabase/server'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import StaffPanel from './StaffPanel'
import ServicesPanel from './ServicesPanel'
import RoomsPanel from './RoomsPanel'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, slug, phone, address')
    .eq('owner_id', user!.id)
    .single()

  if (!business) return <div className="p-8 text-slate-500">No business found.</div>

  const [{ data: staff }, { data: services }, { data: rooms }] = await Promise.all([
    supabase.from('staff').select('*').eq('business_id', business.id).order('full_name'),
    supabase.from('services').select('*').eq('business_id', business.id).order('name'),
    supabase.from('rooms').select('*').eq('business_id', business.id).order('name'),
  ])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-sm text-slate-500">{business.name}</p>
      </div>

      <Tabs defaultValue="staff">
        <TabsList className="mb-6">
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="rooms">Rooms</TabsTrigger>
        </TabsList>

        <TabsContent value="staff">
          <StaffPanel businessId={business.id} staff={staff || []} />
        </TabsContent>

        <TabsContent value="services">
          <ServicesPanel businessId={business.id} services={services || []} />
        </TabsContent>

        <TabsContent value="rooms">
          <RoomsPanel businessId={business.id} rooms={rooms || []} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
