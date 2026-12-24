import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDb, schema } from '../db'
import {
  isUitmStudentEmail,
  isValidMalaysiaPhone,
  resolveCampusValue,
} from '../lib/uitm'
import { notifyVerifiedAdmins } from './notify'
import { checkIpAndKeyRateLimit } from './rateLimit'

export const FEEDBACK_NATURES = [
  'Complaint',
  'Suggestion',
  'Compliment',
] as const

export type FeedbackNature = (typeof FEEDBACK_NATURES)[number]

export const submitFeedbackSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name cannot exceed 100 characters.')
    .regex(
      /^[a-zA-Z\s.'-]+$/,
      'Name can only contain letters, spaces, dots, hyphens, and apostrophes.',
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (v) => isUitmStudentEmail(v),
      'Enter a valid 10-digit @student.uitm.edu.my student email.',
    ),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => isValidMalaysiaPhone(v),
      'Enter a valid Malaysian mobile number (e.g. 012-345 6789 or 011-1234 5678).',
    ),
  campus: z
    .string()
    .trim()
    .min(1, 'Select your UiTM campus.')
    .refine(
      (v) => Boolean(resolveCampusValue(v)),
      'Select a valid UiTM campus.',
    ),
  nature: z.enum(FEEDBACK_NATURES, {
    errorMap: () => ({ message: 'Select a valid feedback category.' }),
  }),
  message: z
    .string()
    .trim()
    .min(10, 'Share at least 10 characters in your message.')
    .max(500, 'Message cannot exceed 500 characters.'),
})

export const submitFeedback = createServerFn({ method: 'POST' })
  .validator(submitFeedbackSchema)
  .handler(async ({ data }) => {
    const rate = checkIpAndKeyRateLimit({
      key: `feedback:${data.email}`,
      limit: 5,
      windowMs: 600_000,
      ipPrefix: 'feedback-ip',
      ipLimit: 10,
    })
    if (!rate.allowed) {
      throw new Error(
        `Too many feedback submissions. Try again in ${rate.retryAfterSec}s.`,
      )
    }

    const canonicalCampus = resolveCampusValue(data.campus)
    const db = await getDb()

    const [created] = await db
      .insert(schema.feedback)
      .values({
        name: data.name,
        email: data.email,
        phone: data.phone,
        campus: canonicalCampus,
        nature: data.nature,
        message: data.message,
      })
      .returning({
        id: schema.feedback.id,
        createdAt: schema.feedback.createdAt,
      })

    await notifyVerifiedAdmins({
      type: 'feedback_submitted',
      title: `New student ${data.nature.toLowerCase()}`,
      body: `${data.name} submitted ${data.nature.toLowerCase()} feedback.`,
      href: '/admin?tab=feedback',
    })

    return {
      ok: true as const,
      feedbackId: created.id,
      nature: data.nature,
      createdAt: created.createdAt.toISOString(),
    }
  })
