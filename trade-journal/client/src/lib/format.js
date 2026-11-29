const round2 = (n) => Math.round(n * 100) / 100;

/** Today's date as YYYY-MM-DD in the user's local timezone. */
export function todayISO() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/**
 * Dates are stored as UTC midnight of the trade day, so format in UTC
 * to avoid showing the previous day for users east of UTC.
 */
export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatMoney(value, { sign = true } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const abs = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const prefix = value > 0 && sign ? '+' : value < 0 ? '-' : '';
  return `${prefix}$${abs}`;
}

/** Positive R:R shows as 1:2.5; negative (a loss) shows as -1R. */
export function formatRR(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value < 0 ? `${round2(value)}R` : `1:${round2(value)}`;
}

export function formatTradeNo(n) {
  return `#${String(n ?? 0).padStart(3, '0')}`;
}

export function formatPrice(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 5 });
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function formatSavedTime(date) {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
