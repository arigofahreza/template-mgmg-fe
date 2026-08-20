import { z } from 'zod'

export const emailTemplateSchema = z.object({
  name: z.string().min(1, 'Template name is required').max(100, 'Max 100 characters'),
  subject: z.string().min(1, 'Subject is required').max(255, 'Max 255 characters'),
  fromName: z.string().max(100).optional(),
  fromEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  previewText: z.string().max(255).optional(),
  htmlContent: z.string().min(1, 'HTML content is required'),
  status: z.enum(['active', 'draft', 'archived']).default('draft'),
})

export type EmailTemplateFormData = z.infer<typeof emailTemplateSchema>
