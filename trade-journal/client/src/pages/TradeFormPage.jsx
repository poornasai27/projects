import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { tradeApi, strategyApi } from '../lib/api.js';
import { emptyForm, fromTrade, toPayload, validateFinal } from '../lib/tradeForm.js';
import { formatSavedTime, formatTradeNo } from '../lib/format.js';
import { cn } from '../lib/cn.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, PageHeader, Spinner } from '../components/ui.jsx';
import { DraftBadge } from '../components/TradeBadges.jsx';
import {
  TradeInfoSection,
  PointsSection,
  EntrySection,
  DisciplineSection,
  ResultSection,
  ScreenshotSection,
  NotesSection,
} from '../components/trade-form/FormSections.jsx';

const AUTOSAVE_DELAY_MS = 1500;
const fieldIdFor = (key) => `field-${key.replace('.', '-')}`;

export default function TradeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [form, setForm] = useState(emptyForm);
  const [saved, setSaved] = useState({ id: id || null, number: null, status: 'draft' });
  const [loading, setLoading] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [autosave, setAutosave] = useState({ state: 'idle', at: null });
  const [finalSaving, setFinalSaving] = useState(false);
  const [strategies, setStrategies] = useState([]);
  const [changeCount, setChangeCount] = useState(0); // bumped when an edit lands during a save

  // Refs give async handlers the latest values without stale closures
  const formRef = useRef(form);
  formRef.current = form;
  const savedRef = useRef(saved);
  const savingRef = useRef(false);   // true while any write is in flight
  const touchedRef = useRef(false);  // true once the user edits anything (prevents saving an empty draft on open)

  // Load strategies, and the trade when editing
  useEffect(() => {
    let cancelled = false;

    strategyApi
      .list()
      .then((d) => { if (!cancelled) setStrategies(d.strategies); })
      .catch(() => {});

    if (isEdit) {
      tradeApi
        .get(id)
        .then(({ trade }) => {
          if (cancelled) return;
          const next = { id: trade._id, number: trade.tradeNumber, status: trade.status };
          savedRef.current = next;
          setSaved(next);
          setForm(fromTrade(trade));
        })
        .catch((err) => {
          if (cancelled) return;
          toast.error(err.message);
          navigate('/', { replace: true });
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    }

    return () => { cancelled = true; };
  }, [id, isEdit, navigate, toast]);

  const update = useCallback((patch) => {
    touchedRef.current = true;
    setForm((f) => ({ ...f, ...patch }));
    setErrors((prev) => {
      const keys = Object.keys(prev).filter((key) =>
        Object.keys(patch).some((p) => key === p || key.startsWith(`${p}.`))
      );
      if (!keys.length) return prev;
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  }, []);

  const patchEntry = useCallback((key, value) => {
    touchedRef.current = true;
    setForm((f) => ({ ...f, entry: { ...f.entry, [key]: value } }));
    setErrors((prev) => {
      if (!prev[`entry.${key}`]) return prev;
      const next = { ...prev };
      delete next[`entry.${key}`];
      return next;
    });
  }, []);

  const createStrategy = useCallback(
    async (name) => {
      try {
        const { strategy } = await strategyApi.create({ name });
        setStrategies((list) => [...list, strategy].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success(`Strategy "${strategy.name}" added`);
        return strategy;
      } catch (err) {
        toast.error(err.message);
        return null;
      }
    },
    [toast]
  );

  /** Writes the form as a draft. Creates the trade on first save, updates it afterwards. */
  const saveDraft = useCallback(
    async ({ silent = false } = {}) => {
      if (savingRef.current) return false;
      savingRef.current = true;
      const snapshot = JSON.stringify(formRef.current);
      setAutosave((a) => ({ ...a, state: 'saving' }));

      try {
        const payload = toPayload(formRef.current, 'draft');
        const current = savedRef.current;
        const res = current.id
          ? await tradeApi.update(current.id, payload)
          : await tradeApi.create(payload);

        const next = { id: res.trade._id, number: res.trade.tradeNumber, status: res.trade.status };
        savedRef.current = next;
        setSaved(next);
        setAutosave({ state: 'saved', at: new Date() });
        if (!silent) toast.success('Draft saved');
        return true;
      } catch (err) {
        setAutosave({ state: 'error', at: null });
        if (!silent) toast.error(err.message);
        return false;
      } finally {
        savingRef.current = false;
        // Edits made during this save need their own save
        if (JSON.stringify(formRef.current) !== snapshot) setChangeCount((c) => c + 1);
      }
    },
    [toast]
  );

  // Autosave: 1.5s after the last edit, while the trade is still a draft
  useEffect(() => {
    const isDraft = saved.status === 'draft';
    if (!touchedRef.current || loading || finalSaving || !isDraft) return undefined;
    const timer = setTimeout(() => { saveDraft({ silent: true }); }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, changeCount, loading, finalSaving, saved.status, saveDraft]);

  const waitForIdle = () =>
    new Promise((resolve) => {
      const check = () => (savingRef.current ? setTimeout(check, 100) : resolve());
      check();
    });

  async function handleSaveTrade() {
    const found = validateFinal(formRef.current);
    setErrors(found);

    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      toast.error('Please complete the highlighted fields.');
      document.getElementById(fieldIdFor(firstKey))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setFinalSaving(true);
    await waitForIdle(); // never race an autosave, or it could create a duplicate trade
    savingRef.current = true;

    try {
      const payload = toPayload(formRef.current, 'final');
      const current = savedRef.current;
      const res = current.id
        ? await tradeApi.update(current.id, payload)
        : await tradeApi.create(payload);

      toast.success(`Trade ${formatTradeNo(res.trade.tradeNumber)} saved`);
      navigate(`/trades/${res.trade._id}`, { replace: true });
    } catch (err) {
      if (err.errors?.length) {
        setErrors(Object.fromEntries(err.errors.map((e) => [e.path, e.message])));
      }
      toast.error(err.message);
    } finally {
      savingRef.current = false;
      setFinalSaving(false);
    }
  }

  if (loading) return <Spinner label="Opening journal…" />;

  const isDraft = saved.status === 'draft';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to={isEdit ? `/trades/${id}` : '/'}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {isEdit ? 'Back to journal entry' : 'All trades'}
      </Link>

      <PageHeader
        eyebrow={saved.number ? `Trade ${formatTradeNo(saved.number)}` : 'Auto-numbered on save'}
        title={isEdit ? 'Edit trade journal' : 'New trade journal'}
        subtitle={`Trader: ${user?.name ?? ''}`}
        actions={isDraft && <DraftBadge />}
      />

      <TradeInfoSection form={form} errors={errors} update={update} />

      <PointsSection
        step={1}
        title="Pre-trade analysis"
        hint="What the chart says before you commit"
        values={form.preTradeAnalysis}
        onChange={(v) => update({ preTradeAnalysis: v })}
        placeholder="e.g. Price is near the 15M supply zone, already tested twice"
      />

      <EntrySection form={form} errors={errors} update={update} patchEntry={patchEntry} />

      <DisciplineSection form={form} errors={errors} update={update} />

      <PointsSection
        step={4}
        title="Good decisions"
        hint="What you did well during this trade"
        values={form.goodDecisions}
        onChange={(v) => update({ goodDecisions: v })}
        placeholder="e.g. Moved stop to break-even after 1:1"
      />

      <PointsSection
        step={5}
        title="Bad decisions"
        hint="What you could have done better"
        values={form.badDecisions}
        onChange={(v) => update({ badDecisions: v })}
        placeholder="e.g. Closed early instead of holding to the 1:2.5 target"
      />

      <ResultSection form={form} errors={errors} update={update} />

      <ScreenshotSection />

      <NotesSection
        form={form}
        errors={errors}
        update={update}
        strategies={strategies}
        onCreateStrategy={createStrategy}
      />

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <AutosaveStatus isDraft={isDraft} state={autosave} />
          <div className="flex gap-2">
            {isDraft && (
              <Button
                variant="secondary"
                onClick={() => saveDraft({ silent: false })}
                disabled={finalSaving}
                loading={autosave.state === 'saving'}
              >
                Save draft
              </Button>
            )}
            <Button size="lg" icon={Save} onClick={handleSaveTrade} loading={finalSaving}>
              {isDraft ? 'Save trade' : 'Save changes'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AutosaveStatus({ isDraft, state }) {
  if (!isDraft) {
    return <p className="text-xs text-slate-500">Editing a saved trade. Changes apply when you save.</p>;
  }

  const views = {
    idle: { text: 'Autosave on', tone: 'text-slate-500', dot: 'bg-slate-500' },
    saving: { text: 'Saving draft…', tone: 'text-amber-300', dot: 'bg-amber-400 animate-pulse' },
    saved: {
      text: state.at ? `Draft saved at ${formatSavedTime(state.at)}` : 'Draft saved',
      tone: 'text-emerald-400',
      dot: 'bg-emerald-400',
    },
    error: {
      text: 'Autosave failed. It will retry on your next change.',
      tone: 'text-rose-400',
      dot: 'bg-rose-400',
    },
  };
  const view = views[state.state] ?? views.idle;

  return (
    <p className={cn('flex items-center gap-2 text-xs', view.tone)} aria-live="polite">
      <span className={cn('h-1.5 w-1.5 rounded-full', view.dot)} />
      {view.text}
    </p>
  );
}
