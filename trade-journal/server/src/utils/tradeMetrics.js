/**
 * R-multiple from prices: how many "risk units" the trade gained or lost.
 *   BUY:  (exit - entry) / |entry - stop|
 *   SELL: (entry - exit) / |entry - stop|
 * Returns null when the data needed is missing or invalid.
 */
export function computeRMultiple({ direction, entryPrice, stopLoss, exitPrice }) {
  const values = [entryPrice, stopLoss, exitPrice];
  if (!values.every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
  if (direction !== 'BUY' && direction !== 'SELL') return null;

  const risk = Math.abs(entryPrice - stopLoss);
  if (risk === 0) return null;

  const move = direction === 'BUY' ? exitPrice - entryPrice : entryPrice - exitPrice;
  return Number((move / risk).toFixed(2));
}
