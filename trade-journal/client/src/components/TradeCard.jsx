import { useNavigate } from 'react-router-dom';
import { Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import { Button } from './ui.jsx';
import { DirectionBadge, DisciplineText, DraftBadge, ResultBadge } from './TradeBadges.jsx';
import { RESULT_STYLES } from '../lib/constants.js';
import { cn } from '../lib/cn.js';
import { formatDate, formatMoney, formatRR, formatTradeNo } from '../lib/format.js';

function Metric({ label, children, className }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className={cn('mt-0.5 text-sm font-semibold text-slate-100', className)}>{children}</dd>
    </div>
  );
}

export default function TradeCard({ trade, onDelete, onDuplicate, duplicating = false }) {
  const navigate = useNavigate();
  const isDraft = trade.status === 'draft';
  const rr = trade.actualRR ?? trade.rMultiple;
  const accent = RESULT_STYLES[trade.result]?.bar ?? 'bg-slate-600';
  const pnlClass =
    trade.pnl > 0 ? 'text-emerald-400' : trade.pnl < 0 ? 'text-rose-400' : 'text-amber-300';

  return (
    <article className="glass group relative flex flex-col overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/15">
      <div className={cn('absolute inset-x-0 top-0 h-1', accent)} />

      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-slate-500">
            TRADE {formatTradeNo(trade.tradeNumber)}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {formatDate(trade.date)}
            {trade.session && <> · {trade.session} Session</>}
          </p>
        </div>
        {isDraft ? <DraftBadge /> : <ResultBadge result={trade.result} />}
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <span className="text-2xl font-bold tracking-tight text-white">{trade.instrument || '—'}</span>
        <DirectionBadge direction={trade.direction} />
        {trade.timeframe && <span className="text-xs text-slate-500">{trade.timeframe}</span>}
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-950/50 p-3.5">
        <Metric label="Risk:Reward">{formatRR(rr)}</Metric>
        <Metric label="P&L" className={isDraft ? '' : pnlClass}>
          {isDraft ? '—' : formatMoney(trade.pnl)}
        </Metric>
        <Metric label="Discipline">
          <DisciplineText value={trade.executionDiscipline} />
        </Metric>
      </dl>

      <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
        <Button size="sm" variant="secondary" icon={Eye} onClick={() => navigate(`/trades/${trade._id}`)}>
          View
        </Button>
        <Button size="sm" variant="secondary" icon={Pencil} onClick={() => navigate(`/trades/${trade._id}/edit`)}>
          Edit
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={Copy}
          loading={duplicating}
          onClick={() => onDuplicate(trade)}
          title="Create a new draft from this plan"
        >
          Duplicate
        </Button>
        <Button
          size="sm"
          variant="danger"
          icon={Trash2}
          onClick={() => onDelete(trade)}
          className="ml-auto"
          aria-label={`Delete trade ${formatTradeNo(trade.tradeNumber)}`}
        />
      </footer>
    </article>
  );
}
