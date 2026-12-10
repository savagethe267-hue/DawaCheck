const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  preferredLanguage: z.enum(['en', 'ur']).optional().default('en')
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(100)
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  preferredLanguage: z.enum(['en', 'ur']),
  expiryAlertDays: z.coerce.number().int().min(7).max(180)
});

const cabinetCreateSchema = z.object({
  medicineName: z.string().trim().min(2, 'Medicine name is required').max(140),
  genericComposition: z.string().trim().max(240).optional().default(''),
  familyMember: z.string().trim().min(1).max(60).optional().default('Self'),
  category: z.string().trim().min(1).max(60).optional().default('Medicine'),
  dosageSchedule: z.string().trim().max(300).optional().default(''),
  frequencyPerDay: z.coerce.number().int().min(1).max(12).optional().default(1),
  expDate: z.string().trim().max(32).optional().default('UNREADABLE'),
  notes: z.string().trim().max(500).optional().default(''),
  status: z.enum(['active', 'completed', 'expired_disposed']).optional().default('active'),
  linkedScanId: z.string().trim().max(100).nullable().optional().default(null)
});

const cabinetUpdateSchema = z.object({
  medicineName: z.string().trim().min(2).max(140).optional(),
  genericComposition: z.string().trim().max(240).optional(),
  familyMember: z.string().trim().min(1).max(60).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  dosageSchedule: z.string().trim().max(300).optional(),
  frequencyPerDay: z.coerce.number().int().min(1).max(12).optional(),
  expDate: z.string().trim().max(32).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['active', 'completed', 'expired_disposed']).optional(),
  markTaken: z.boolean().optional()
});

const feedbackSchema = z.object({
  wasCorrect: z.boolean({ required_error: 'Please indicate whether the result was accurate' }),
  comment: z.string().trim().max(400).optional().default('')
});

const analyzeBodySchema = z.object({
  sampleKey: z.enum(['augmentin', 'pand', 'dolo650']).optional(),
  imageBase64: z.string().min(20).optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']).optional(),
  familyMember: z.string().trim().max(60).optional().default('Self'),
  userNotes: z.string().trim().max(300).optional().default('')
});

const scansQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  status: z
    .enum(['all', 'authentic', 'suspicious', 'fake', 'uncertain', 'expired', 'expiring_soon'])
    .optional()
    .default('all'),
  category: z.string().trim().max(60).optional().default('all'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(6)
});

const VisionExtractionSchema = z.object({
  isMedicineStrip: z.boolean(),
  medicineName: z.string().trim().min(1).max(180),
  genericComposition: z.string().trim().max(300).default('Composition not clearly visible on strip'),
  batchCode: z.string().trim().max(60).default('UNREADABLE'),
  mfgDate: z.string().trim().max(40).default('UNREADABLE'),
  expDate: z.string().trim().max(40).default('UNREADABLE'),
  category: z.string().trim().max(80).default('Medicine'),
  purpose: z.string().trim().min(5).max(800),
  authenticity: z.object({
    status: z.enum(['authentic', 'suspicious', 'fake', 'uncertain']),
    confidenceScore: z.number().min(0).max(100),
    badgeLabel: z.string().trim().min(2).max(60),
    pillLabel: z.string().trim().min(2).max(40),
    summary: z.string().trim().min(5).max(600),
    indicators: z.array(z.string().trim().max(240)).max(6).default([])
  }),
  expiry: z.object({
    status: z.enum(['valid', 'expiring_soon', 'expired', 'unreadable']),
    pillLabel: z.string().trim().min(2).max(40),
    formattedDate: z.string().trim().max(60),
    timeframeText: z.string().trim().max(80).default(''),
    note: z.string().trim().max(500)
  }),
  dosage: z.object({
    population: z.string().trim().max(80).default('Adults'),
    instructions: z.string().trim().min(5).max(600),
    scheduleTags: z.array(z.string().trim().max(40)).max(5).default([]),
    maxDaily: z.string().trim().max(60).default('CHECK LABEL'),
    warning: z.string().trim().max(120).default('Pharmacist check')
  }),
  disclaimer: z.string().trim().max(400).optional()
});

const CabinetSafetySchema = z.object({
  interactionRisk: z.enum(['none', 'caution', 'high']),
  alerts: z.array(z.string().trim().max(260)).max(4).default([]),
  tailoredAdvice: z.string().trim().max(500).default('')
});

module.exports = {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  cabinetCreateSchema,
  cabinetUpdateSchema,
  feedbackSchema,
  analyzeBodySchema,
  scansQuerySchema,
  VisionExtractionSchema,
  CabinetSafetySchema
};
