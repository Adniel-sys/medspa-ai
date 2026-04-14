import { z } from 'zod'

export const bookingSchema = z.object({
  business_id: z.string().uuid(),
  service_id: z.string().uuid(),
  scheduled_at: z.string().datetime(),
  client: z.object({
    full_name: z.string().min(2, 'Full name is required'),
    phone: z
      .string()
      .regex(/^(09|\+639)\d{9}$/, 'Enter a valid Philippine mobile number (e.g. 09171234567)'),
    email: z.string().email('Enter a valid email').optional().or(z.literal('')),
    notes: z.string().max(500).optional(),
  }),
})

export type BookingInput = z.infer<typeof bookingSchema>
