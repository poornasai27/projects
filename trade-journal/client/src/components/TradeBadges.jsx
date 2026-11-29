import { cn } from '../lib/cn.js';
import { RESULT_STYLES, DIRECTION_STYLES, DISCIPLINE_STYLES } from '../lib/constants.js';

const pill = 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider';

export function ResultBadge({ result }) {
  const s = RESULT_STYLES[result];
  if (!s) return null;
  return (
    <span className={cn(pill, s.badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}

export function DirectionBadge({ direction }) {
  if (!DIRECTION_STYLES[direction]) return null;
  return <span className={cn(pill, DIRECTION_STYLES[direction])}>{direction}</span>;
}

export function DisciplineText({ value }) {
  if (!value) return <span className="text-slate-500">—</span>;
  return <span className={cn('font-semibold', DISCIPLINE_STYLES[value])}>{value}</span>;
}

export function DraftBadge() {
  return (
    <span className={cn(pill, 'border-slate-600/50 bg-slate-700/30 text-slate-300')}>
      DRAFT
    </span>
  );
}
