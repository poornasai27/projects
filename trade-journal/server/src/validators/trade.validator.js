import { z } from 'zod';
import {
  SESSIONS, DIRECTIONS, TIMEFRAMES, DISCIPLINE,
  RESULTS, EMOTIONS, MISTAKES,
} from '../utils/constants.js';

const points = (max = 5) => z.array(z.string().trim().max(500)).max(max);

// Empty input becomes "not provided". min defaults to 0; actualRR may be negative.
const optionalNumber = (min = 0) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z.number().finite().min(min).optional()
  );

const tradeBase = z.object({
  date: z.coerce.date(),
  session: z.enum(SESSIONS),
  instrument: z.string().trim().max(20).transform((s) => s.toUpperCase()),
  direction: z.enum(DIRECTIONS),
  timeframe: z.enum(TIMEFRAMES),

  preTradeAnalysis: points(5).default([]),
  entryConditions: points(5).default([]),
  entry: z
    .object({
      entryPrice: optionalNumber(),
      stopLoss: optionalNumber(),
      takeProfit: optionalNumber(),
      riskAmount: optionalNumber(),
      positionSize: optionalNumber(),
    })
    .default({}),

  executionDiscipline: z.enum(DISCIPLINE),
  disciplineNote: z.string().trim().max(2000).default(''),

  goodDecisions: points(5).default([]),
  badDecisions: points(5).default([]),

  result: z.enum(RESULTS),
  exitPrice: optionalNumber(),
  pnl: z.coerce.number().finite().default(0),
  actualRR: optionalNumber(-100),
  tradeDurationMinutes: optionalNumber(),

  lessonLearned: z.string().trim().max(5000).default(''),
  mistakeCategory: z.enum(MISTAKES).default('None'),
  strategy: z.string().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).default([]),
  emotionalState: z.enum(EMOTIONS).default('Neutral'),
  confidence: z.coerce.number().int().min(1).max(10).default(5),

  status: z.enum(['draft', 'final']).default('final'),
});

// Final trades: every required field present and the business rules satisfied.
export const finalTradeSchema = tradeBase.superRefine((d, ctx) => {
  if (d.instrument.length < 2) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['instrument'], message: 'Enter an instrument such as XAUUSD' });
  }
  if (d.entry.entryPrice === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['entry', 'entryPrice'], message: 'Entry price is required' });
  }
  if (d.executionDiscipline !== 'YES' && d.disciplineNote.length < 5) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['disciplineNote'],
      message: 'Explain why the plan was not fully followed',
    });
  }
});

// Drafts: every field optional or nullable so autosave never fails on partial data.
const draftShape = Object.fromEntries(
  Object.entries(tradeBase.shape).map(([key, schema]) => [key, schema.nullable().optional()])
);
export const draftTradeSchema = z.object(draftShape);

/** Picks the strict or lenient schema based on the requested status. */
export function parseTradeBody(body = {}) {
  if (body.status === 'draft') {
    return { ...draftTradeSchema.parse(body), status: 'draft' };
  }
  return { ...finalTradeSchema.parse(body), status: 'final' };
}

export const tradeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  from: z.string().optional(),
  to: z.string().optional(),
  session: z.enum(SESSIONS).optional(),
  instrument: z.string().optional(),
  direction: z.enum(DIRECTIONS).optional(),
  result: z.enum(RESULTS).optional(),
  discipline: z.enum(DISCIPLINE).optional(),
  status: z.enum(['draft', 'final']).optional(),
  search: z.string().max(100).optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
});
