import { z } from 'zod'

export const staffSchema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email required').optional().or(z.literal('')),
  phone: z.string().optional(),
  role: z.enum(['admin', 'staff']),
  color_hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color'),
  is_active: z.boolean().default(true),
})

export type StaffInput = z.infer<typeof staffSchema>

export const availabilitySchema = z.object({
  staff_id: z.string().uuid(),
  slots: z.array(
    z.object({
      day_of_week: z.number().min(0).max(6),
      start_time: z.string(),
      end_time: z.string(),
      is_available: z.boolean(),
    })
  ),
})
