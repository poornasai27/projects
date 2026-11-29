import { todayISO } from './format.js';

export const MAX_POINTS = 5;
const START_POINTS = 3;

/** Empty, default-valued form state for a new trade. */
export function emptyForm() {
  return {
    date: todayISO(),
    session: '',
    instrument: '',
    direction: '',
    timeframe: '',

    preTradeAnalysis: Array(START_POINTS).fill(''),
    entryConditions: Array(START_POINTS).fill(''),
    entry: { entryPrice: '', stopLoss: '', takeProfit: '', riskAmount: '', positionSize: '' },

    executionDiscipline: '',
    disciplineNote: '',

    goodDecisions: Array(START_POINTS).fill(''),
    badDecisions: Array(START_POINTS).fill(''),

    result: '',
    exitPrice: '',
    pnl: '',
    actualRR: '',
    tradeDurationMinutes: '',

    lessonLearned: '',
    mistakeCategory: 'None',
    strategy: '',
    tags: [],
    emotionalState: 'Neutral',
    confidence: 5,
  };
}

const str = (v) => (v === null || v === undefined ? '' : String(v));
const padPoints = (arr) => {
  const list = (arr || []).slice(0, MAX_POINTS);
  while (list.length < START_POINTS) list.push('');
  return list;
};

/** Converts a saved trade from the API into form state. */
export function fromTrade(t) {
  const base = emptyForm();
  return {
    ...base,
    date: t.date ? new Date(t.date).toISOString().slice(0, 10) : base.date,
    session: t.session || '',
    instrument: t.instrument || '',
    direction: t.direction || '',
    timeframe: t.timeframe || '',
    preTradeAnalysis: padPoints(t.preTradeAnalysis),
    entryConditions: padPoints(t.entryConditions),
    entry: {
      entryPrice: str(t.entry?.entryPrice),
      stopLoss: str(t.entry?.stopLoss),
      takeProfit: str(t.entry?.takeProfit),
      riskAmount: str(t.entry?.riskAmount),
      positionSize: str(t.entry?.positionSize),
    },
    executionDiscipline: t.executionDiscipline || '',
    disciplineNote: t.disciplineNote || '',
    goodDecisions: padPoints(t.goodDecisions),
    badDecisions: padPoints(t.badDecisions),
    result: t.result || '',
    exitPrice: str(t.exitPrice),
    pnl: str(t.pnl),
    actualRR: str(t.actualRR),
    tradeDurationMinutes: str(t.tradeDurationMinutes),
    lessonLearned: t.lessonLearned || '',
    mistakeCategory: t.mistakeCategory || 'None',
    strategy: t.strategy?._id || (typeof t.strategy === 'string' ? t.strategy : ''),
    tags: t.tags || [],
    emotionalState: t.emotionalState || 'Neutral',
    confidence: t.confidence ?? 5,
  };
}

/** Returns a number, or null when the input is empty or not a valid number. */
export function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const cleanPoints = (arr) => arr.map((s) => s.trim()).filter(Boolean);
const orNull = (v) => (v === '' || v === undefined ? null : v);

/** Converts form state into the API payload. */
export function toPayload(form, status) {
  return {
    status,
    date: orNull(form.date),
    session: orNull(form.session),
    instrument: form.instrument.trim().toUpperCase(),
    direction: orNull(form.direction),
    timeframe: orNull(form.timeframe),

    preTradeAnalysis: cleanPoints(form.preTradeAnalysis),
    entryConditions: cleanPoints(form.entryConditions),
    entry: {
      entryPrice: toNumber(form.entry.entryPrice),
      stopLoss: toNumber(form.entry.stopLoss),
      takeProfit: toNumber(form.entry.takeProfit),
      riskAmount: toNumber(form.entry.riskAmount),
      positionSize: toNumber(form.entry.positionSize),
    },

    executionDiscipline: orNull(form.executionDiscipline),
    disciplineNote: form.disciplineNote.trim(),

    goodDecisions: cleanPoints(form.goodDecisions),
    badDecisions: cleanPoints(form.badDecisions),

    result: orNull(form.result),
    exitPrice: toNumber(form.exitPrice),
    pnl: toNumber(form.pnl) ?? 0,
    actualRR: toNumber(form.actualRR),
    tradeDurationMinutes: toNumber(form.tradeDurationMinutes),

    lessonLearned: form.lessonLearned.trim(),
    mistakeCategory: form.mistakeCategory || 'None',
    strategy: orNull(form.strategy),
    tags: form.tags,
    emotionalState: form.emotionalState || 'Neutral',
    confidence: Number(form.confidence) || 5,
  };
}

/** Planned reward-to-risk from the entry, stop and target prices. */
export function plannedRR({ entry, direction }) {
  const e = toNumber(entry.entryPrice);
  const s = toNumber(entry.stopLoss);
  const t = toNumber(entry.takeProfit);
  if (e === null || s === null || t === null) return null;
  const risk = Math.abs(e - s);
  if (risk === 0) return null;
  const reward = direction === 'SELL' ? e - t : direction === 'BUY' ? t - e : Math.abs(t - e);
  return Math.round((reward / risk) * 100) / 100;
}

/**
 * Client-side checks for a final save. Keys match the server's error paths,
 * so server errors can be shown on the same fields.
 */
export function validateFinal(form) {
  const errors = {};

  if (!form.date) errors.date = 'Pick the trade date';
  if (!form.session) errors.session = 'Choose a session';
  if (form.instrument.trim().length < 2) errors.instrument = 'Enter an instrument, e.g. XAUUSD';
  if (!form.direction) errors.direction = 'Choose BUY or SELL';
  if (!form.timeframe) errors.timeframe = 'Choose a timeframe';

  const entryPrice = toNumber(form.entry.entryPrice);
  if (entryPrice === null || entryPrice <= 0) errors['entry.entryPrice'] = 'Entry price is required';

  for (const key of ['stopLoss', 'takeProfit', 'riskAmount', 'positionSize']) {
    const v = toNumber(form.entry[key]);
    if (v !== null && v < 0) errors[`entry.${key}`] = 'Cannot be negative';
  }

  if (!form.executionDiscipline) errors.executionDiscipline = 'Answer the discipline question';
  if (
    form.executionDiscipline &&
    form.executionDiscipline !== 'YES' &&
    form.disciplineNote.trim().length < 5
  ) {
    errors.disciplineNote = 'Explain why the plan was not fully followed';
  }

  if (!form.result) errors.result = 'Select the trade result';

  const exitPrice = toNumber(form.exitPrice);
  if (exitPrice !== null && exitPrice < 0) errors.exitPrice = 'Cannot be negative';
  if (form.pnl !== '' && toNumber(form.pnl) === null) errors.pnl = 'Enter a valid number';

  return errors;
}
