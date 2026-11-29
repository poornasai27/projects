import Trade from '../models/Trade.js';
import { parseTradeBody, tradeQuerySchema } from '../validators/trade.validator.js';
import { computeRMultiple } from '../utils/tradeMetrics.js';

// Every query is scoped to req.user._id, so users can never touch each other's trades.
const ownedBy = (req) => ({ user: req.user._id });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const POPULATE_STRATEGY = { path: 'strategy', select: 'name color' };

const ARRAY_FIELDS = new Set([
  'preTradeAnalysis', 'entryConditions', 'goodDecisions', 'badDecisions', 'tags',
]);

// Fields a user can write through the API. tradeNumber, user and screenshots are never set here.
const TRADE_FIELDS = [
  'date', 'session', 'instrument', 'direction', 'timeframe',
  'preTradeAnalysis', 'entryConditions', 'entry',
  'executionDiscipline', 'disciplineNote',
  'goodDecisions', 'badDecisions',
  'result', 'exitPrice', 'pnl', 'actualRR', 'rMultiple', 'tradeDurationMinutes',
  'lessonLearned', 'mistakeCategory', 'strategy', 'tags', 'emotionalState', 'confidence',
  'status',
];

/**
 * Converts parsed input into document fields.
 * null/'' means "clear this field". Missing keys are left untouched on update.
 */
function toDocFields(data) {
  const out = {};
  for (const key of TRADE_FIELDS) {
    if (!(key in data)) continue;
    const value = data[key];
    if (ARRAY_FIELDS.has(key)) {
      out[key] = value ?? [];
    } else if (key === 'entry') {
      out.entry = value
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, v ?? undefined]))
        : undefined;
    } else {
      out[key] = value === null || value === '' ? undefined : value;
    }
  }
  return out;
}

function withComputed(data) {
  return {
    ...data,
    rMultiple: computeRMultiple({
      direction: data.direction,
      entryPrice: data.entry?.entryPrice,
      stopLoss: data.entry?.stopLoss,
      exitPrice: data.exitPrice,
    }),
  };
}

async function nextTradeNumber(userId) {
  const last = await Trade.findOne({ user: userId })
    .sort({ tradeNumber: -1 })
    .select('tradeNumber')
    .lean();
  return (last?.tradeNumber ?? 0) + 1;
}

// POST /api/trades
export async function createTrade(req, res) {
  const data = withComputed(parseTradeBody(req.body));
  const fields = toDocFields(data);

  // Retry if two saves race for the same trade number (the unique index catches it)
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const trade = await Trade.create({
        ...fields,
        user: req.user._id,
        tradeNumber: await nextTradeNumber(req.user._id),
      });
      return res.status(201).json({ trade });
    } catch (err) {
      if (err.code !== 11000 || attempt === 3) throw err;
    }
  }
}

// GET /api/trades?page=1&limit=9&result=WIN&search=...
export async function listTrades(req, res) {
  const q = tradeQuerySchema.parse(req.query);
  const filter = ownedBy(req);

  if (q.from || q.to) {
    filter.date = {};
    if (q.from) filter.date.$gte = new Date(q.from);
    if (q.to) {
      const end = new Date(q.to);
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (q.session) filter.session = q.session;
  if (q.instrument) filter.instrument = q.instrument.toUpperCase();
  if (q.direction) filter.direction = q.direction;
  if (q.result) filter.result = q.result;
  if (q.discipline) filter.executionDiscipline = q.discipline;
  if (q.status) filter.status = q.status;

  if (q.search) {
    const term = escapeRegex(q.search);
    const digits = Number(q.search.replace(/\D/g, ''));
    filter.$or = [
      { lessonLearned: { $regex: term, $options: 'i' } },
      { disciplineNote: { $regex: term, $options: 'i' } },
      { preTradeAnalysis: { $regex: term, $options: 'i' } },
      { goodDecisions: { $regex: term, $options: 'i' } },
      { badDecisions: { $regex: term, $options: 'i' } },
      { instrument: { $regex: term, $options: 'i' } },
      ...(digits ? [{ tradeNumber: digits }] : []),
    ];
  }

  const sortDir = q.sort === 'oldest' ? 1 : -1;
  const [items, total] = await Promise.all([
    Trade.find(filter)
      .sort({ date: sortDir, tradeNumber: sortDir })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate(POPULATE_STRATEGY)
      .lean(),
    Trade.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: { page: q.page, limit: q.limit, total, pages: Math.max(1, Math.ceil(total / q.limit)) },
  });
}

// GET /api/trades/:id
export async function getTrade(req, res) {
  const trade = await Trade.findOne({ _id: req.params.id, ...ownedBy(req) })
    .populate(POPULATE_STRATEGY)
    .lean();
  if (!trade) return res.status(404).json({ message: 'Trade not found' });
  res.json({ trade });
}

// PUT /api/trades/:id
export async function updateTrade(req, res) {
  const existing = await Trade.findOne({ _id: req.params.id, ...ownedBy(req) });
  if (!existing) return res.status(404).json({ message: 'Trade not found' });

  const data = withComputed(parseTradeBody(req.body));
  for (const [key, value] of Object.entries(toDocFields(data))) {
    existing.set(key, value);
  }
  await existing.save();
  await existing.populate(POPULATE_STRATEGY);

  res.json({ trade: existing });
}

// DELETE /api/trades/:id
export async function deleteTrade(req, res) {
  const trade = await Trade.findOneAndDelete({ _id: req.params.id, ...ownedBy(req) });
  if (!trade) return res.status(404).json({ message: 'Trade not found' });
  // Phase 3 also removes the Cloudinary images listed in trade.screenshots
  res.json({ message: 'Trade deleted', tradeNumber: trade.tradeNumber });
}

// POST /api/trades/:id/duplicate
// Copies the plan (analysis, entry conditions, levels, setup) into a new draft.
// Results, decisions, notes and screenshots are not copied.
export async function duplicateTrade(req, res) {
  const source = await Trade.findOne({ _id: req.params.id, ...ownedBy(req) }).lean();
  if (!source) return res.status(404).json({ message: 'Trade not found' });

  const copy = await Trade.create({
    user: req.user._id,
    tradeNumber: await nextTradeNumber(req.user._id),
    status: 'draft',
    date: new Date(),
    session: source.session,
    instrument: source.instrument,
    direction: source.direction,
    timeframe: source.timeframe,
    preTradeAnalysis: source.preTradeAnalysis ?? [],
    entryConditions: source.entryConditions ?? [],
    entry: source.entry ?? {},
    strategy: source.strategy ?? null,
    tags: source.tags ?? [],
    emotionalState: 'Neutral',
    confidence: 5,
    mistakeCategory: 'None',
  });

  res.status(201).json({ trade: copy });
}
