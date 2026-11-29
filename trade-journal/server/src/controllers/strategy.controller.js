import Strategy from '../models/Strategy.js';
import Trade from '../models/Trade.js';
import { strategyInputSchema } from '../validators/strategy.validator.js';

// GET /api/strategies
export async function listStrategies(req, res) {
  const strategies = await Strategy.find({ user: req.user._id }).sort({ name: 1 }).lean();
  res.json({ strategies });
}

// POST /api/strategies
export async function createStrategy(req, res) {
  const data = strategyInputSchema.parse(req.body);
  try {
    const strategy = await Strategy.create({ ...data, user: req.user._id });
    res.status(201).json({ strategy });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already have a strategy with this name' });
    }
    throw err;
  }
}

// DELETE /api/strategies/:id  (detaches it from any trades that used it)
export async function deleteStrategy(req, res) {
  const strategy = await Strategy.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!strategy) return res.status(404).json({ message: 'Strategy not found' });

  await Trade.updateMany(
    { user: req.user._id, strategy: strategy._id },
    { $set: { strategy: null } }
  );
  res.json({ message: 'Strategy deleted' });
}
