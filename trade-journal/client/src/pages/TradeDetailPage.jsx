import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Copy, FileQuestion, ImagePlus, Pencil, Target, Trash2 } from 'lucide-react';
import { tradeApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Card, EmptyState, Modal, SectionCard, Spinner } from '../components/ui.jsx';
import { DirectionBadge, DisciplineText, DraftBadge, ResultBadge } from '../components/TradeBadges.jsx';
import { RESULT_STYLES } from '../lib/constants.js';
import { cn } from '../lib/cn.js';
import {
  formatDate, formatDuration, formatMoney, formatPrice, formatRR, formatTradeNo,
} from '../lib/format.js';

function Stat({ label, value, tone, icon: Icon }) {
  return (
    <div className="glass p-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </div>
      <p className={cn('mt-2 text-xl font-bold tracking-tight text-white', tone)}>{value}</p>
    </div>
  );
}

function NumberedList({ items, empty }) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return <p className="text-sm italic text-slate-600">{empty}</p>;
  return (
    <ol className="space-y-3">
      {list.map((text, i) => (
        <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-300">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-semibold text-emerald-300">
            {i + 1}
          </span>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.05] py-2.5 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-100">{children}</span>
    </div>
  );
}

export default function TradeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [trade, setTrade] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    tradeApi
      .get(id)
      .then(({ trade: t }) => { if (active) setTrade(t); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function handleDelete() {
    setBusy(true);
    try {
      await tradeApi.remove(trade._id);
      toast.success(`Trade ${formatTradeNo(trade.tradeNumber)} deleted`);
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  async function handleDuplicate() {
    setBusy(true);
    try {
      const { trade: copy } = await tradeApi.duplicate(trade._id);
      toast.success(`Template created as ${formatTradeNo(copy.tradeNumber)}`);
      navigate(`/trades/${copy._id}/edit`);
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading journal entry…" />;

  if (error || !trade) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="Trade not found"
        description={error || 'This entry may have been deleted.'}
        action={<Button variant="secondary" onClick={() => navigate('/')}>Back to journal</Button>}
      />
    );
  }

  const isDraft = trade.status === 'draft';
  const rr = trade.actualRR ?? trade.rMultiple;
  const resultStyle = RESULT_STYLES[trade.result];
  const pnlTone = trade.pnl > 0 ? 'text-emerald-400' : trade.pnl < 0 ? 'text-rose-400' : 'text-amber-300';

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        All trades
      </Link>

      {/* Header */}
      <Card className="relative overflow-hidden">
        <div className={cn('absolute inset-x-0 top-0 h-1', resultStyle?.bar ?? 'bg-slate-600')} />
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.25em] text-slate-500">
              TRADE {formatTradeNo(trade.tradeNumber)}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {trade.instrument || '—'}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {formatDate(trade.date)}
              {trade.session && ` · ${trade.session} Session`}
              {trade.timeframe && ` · ${trade.timeframe}`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <DirectionBadge direction={trade.direction} />
              {isDraft ? <DraftBadge /> : <ResultBadge result={trade.result} />}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Pencil} onClick={() => navigate(`/trades/${trade._id}/edit`)}>
              Edit
            </Button>
            <Button variant="secondary" icon={Copy} onClick={handleDuplicate} loading={busy}>
              Duplicate
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setConfirmOpen(true)} disabled={busy}>
              Delete
            </Button>
          </div>
        </div>
      </Card>

      {/* Key numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Result"
          value={isDraft ? 'Draft' : trade.result}
          tone={resultStyle?.text}
          icon={Target}
        />
        <Stat label="Risk:Reward" value={formatRR(rr)} />
        <Stat label="P&L" value={isDraft ? '—' : formatMoney(trade.pnl)} tone={isDraft ? '' : pnlTone} />
        <Stat label="Duration" value={formatDuration(trade.tradeDurationMinutes)} icon={Clock} />
      </div>

      {/* Journal body */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Pre-trade analysis">
          <NumberedList items={trade.preTradeAnalysis} empty="No pre-trade analysis recorded." />
        </SectionCard>

        <SectionCard title="Entry conditions">
          <NumberedList items={trade.entryConditions} empty="No entry conditions recorded." />
          <div className="mt-6 rounded-xl bg-slate-950/50 px-4 py-1">
            <Row label="Entry price">{formatPrice(trade.entry?.entryPrice)}</Row>
            <Row label="Stop loss">{formatPrice(trade.entry?.stopLoss)}</Row>
            <Row label="Take profit">{formatPrice(trade.entry?.takeProfit)}</Row>
            <Row label="Risk amount">{trade.entry?.riskAmount != null ? `$${trade.entry.riskAmount}` : '—'}</Row>
            <Row label="Position size">{formatPrice(trade.entry?.positionSize)}</Row>
          </div>
        </SectionCard>

        <SectionCard title="Execution discipline">
          <Row label="Followed the plan">
            <DisciplineText value={trade.executionDiscipline} />
          </Row>
          {trade.disciplineNote && (
            <p className="mt-4 rounded-xl border border-white/[0.06] bg-slate-950/50 p-4 text-sm leading-relaxed text-slate-300">
              {trade.disciplineNote}
            </p>
          )}
        </SectionCard>

        <SectionCard title="Context">
          <Row label="Mistake category">{trade.mistakeCategory || 'None'}</Row>
          <Row label="Strategy">{trade.strategy?.name || 'None'}</Row>
          <Row label="Emotional state">{trade.emotionalState || '—'}</Row>
          <div className="border-t border-white/[0.05] pt-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-slate-500">Confidence</span>
              <span className="font-semibold text-slate-100">{trade.confidence ?? '—'}/10</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                style={{ width: `${(trade.confidence ?? 0) * 10}%` }}
              />
            </div>
          </div>
          {trade.tags?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {trade.tags.map((tag) => (
                <span key={tag} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-200">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Good decisions">
          <NumberedList items={trade.goodDecisions} empty="No good decisions recorded." />
        </SectionCard>

        <SectionCard title="Bad decisions">
          <NumberedList items={trade.badDecisions} empty="No bad decisions recorded." />
        </SectionCard>

        <SectionCard title="What I learned" className="lg:col-span-2">
          {trade.lessonLearned ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{trade.lessonLearned}</p>
          ) : (
            <p className="text-sm italic text-slate-600">No reflection recorded yet.</p>
          )}
        </SectionCard>

        <SectionCard title="Screenshots" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            {['Before entry', 'Entry', 'Exit'].map((label) => (
              <div
                key={label}
                className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 bg-slate-950/40 text-slate-500"
              >
                <ImagePlus className="h-6 w-6" />
                <span className="text-xs font-medium">{label}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">Screenshot uploads are added in the next phase.</p>
        </SectionCard>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !busy && setConfirmOpen(false)}
        title="Delete this trade?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" icon={Trash2} onClick={handleDelete} loading={busy}>
              Delete trade
            </Button>
          </>
        }
      >
        <p>
          {formatTradeNo(trade.tradeNumber)} and all of its notes will be permanently removed. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
