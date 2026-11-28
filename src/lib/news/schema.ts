import { z } from 'zod';

export const CATEGORY_IDS = ['kindness', 'gratitude', 'discovery', 'community', 'environment', 'creativity', 'self-care'] as const;

export const MissionSchema = z.object({
  title: z.string().min(3).max(80),
  description: z.string().min(10).max(400),
  steps: z.array(z.string().min(3).max(200)).min(1).max(5),
  estimatedMinutes: z.number().int().min(1).max(180),
  accessibilityNotes: z.string().max(300).nullable().optional(),
});

// Shape the Positivity Radar model must return for each candidate article.
export const RadarOutputSchema = z.object({
  relevant: z.boolean(),
  positive: z.boolean(),
  title: z.string().max(200),
  summary: z.string().max(500),
  category: z.enum(CATEGORY_IDS),
  districtHint: z.string().max(80).nullable(),
  evidence: z.string().max(300),
  mission: MissionSchema.nullable(),
  rejectionReason: z.string().max(300).nullable(),
});
export type RadarOutput = z.infer<typeof RadarOutputSchema>;

export const VerifiedStorySchema = z.object({
  title: z.string().min(3),
  titleEn: z.string().min(3).optional(),
  url: z.string().url(),
  publisher: z.string().min(2),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}/).nullable(),
  summary: z.string().min(10),
  evidence: z.string().min(3),
  category: z.enum(CATEGORY_IDS),
  districtHint: z.string().nullable(),
  mission: MissionSchema,
  retrievedAt: z.string(),
});
export type VerifiedStory = z.infer<typeof VerifiedStorySchema>;
