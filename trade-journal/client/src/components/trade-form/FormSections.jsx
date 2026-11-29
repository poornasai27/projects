import { useState } from 'react';
import { ImagePlus, Plus, X } from 'lucide-react';
import { SectionCard, Field, Input, Textarea, Select, Segmented, Button } from '../ui.jsx';
import PointList from '../PointList.jsx';
import { SESSIONS, TIMEFRAMES, MISTAKES, EMOTIONS } from '../../lib/constants.js';
import { plannedRR } from '../../lib/tradeForm.js';
import { formatRR } from '../../lib/format.js';

const asOptions = (list) => list.map((v) => ({ value: v, label: v }));
const fieldId = (key) => `field-${key.replace('.', '-')}`;

const BUY_ACTIVE = 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300';
const SELL_ACTIVE = 'border-rose-500/50 bg-rose-500/15 text-rose-300';
const AMBER_ACTIVE = 'border-amber-500/50 bg-amber-500/15 text-amber-300';

/* ---------- Trade information ---------- */
export function TradeInfoSection({ form, errors, update }) {
  return (
    <SectionCard title="Trade information" hint="The core details of this setup">
      <div className="grid gap-6 md:grid-cols-2">
        <Field id={fieldId('date')} label="Date" error={errors.date}>
          <Input
            type="date"
            value={form.date}
            error={errors.date}
            onChange={(e) => update({ date: e.target.value })}
          />
        </Field>

        <Field id={fieldId('instrument')} label="Instrument" error={errors.instrument}>
          <Input
            placeholder="XAUUSD, EURUSD, GBPUSD…"
            maxLength={20}
            value={form.instrument}
            error={errors.instrument}
            onChange={(e) => update({ instrument: e.target.value.toUpperCase() })}
          />
        </Field>

        <Field id={fieldId('session')} label="Trading session" error={errors.session} className="md:col-span-2">
          <Segmented options={asOptions(SESSIONS)} value={form.session} onChange={(v) => update({ session: v })} />
        </Field>

        <Field id={fieldId('direction')} label="Direction" error={errors.direction}>
          <Segmented
            options={[
              { value: 'BUY', label: 'BUY', active: BUY_ACTIVE },
              { value: 'SELL', label: 'SELL', active: SELL_ACTIVE },
            ]}
            value={form.direction}
            onChange={(v) => update({ direction: v })}
          />
        </Field>

        <Field id={fieldId('timeframe')} label="Timeframe" error={errors.timeframe}>
          <Segmented options={asOptions(TIMEFRAMES)} value={form.timeframe} onChange={(v) => update({ timeframe: v })} />
        </Field>
      </div>
    </SectionCard>
  );
}

/* ---------- Reusable numbered-points section ---------- */
export function PointsSection({ step, title, hint, values, onChange, placeholder }) {
  return (
    <SectionCard step={step} title={title} hint={hint}>
      <PointList values={values} onChange={onChange} placeholder={placeholder} />
    </SectionCard>
  );
}

/* ---------- 2. Entry conditions + price levels ---------- */
const ENTRY_FIELDS = [
  { key: 'entryPrice', label: 'Entry price', required: true },
  { key: 'stopLoss', label: 'Stop loss' },
  { key: 'takeProfit', label: 'Take profit' },
  { key: 'riskAmount', label: 'Risk amount ($)' },
  { key: 'positionSize', label: 'Position size (optional)' },
];

export function EntrySection({ form, errors, update, patchEntry }) {
  const rr = plannedRR(form);

  return (
    <SectionCard
      step={2}
      title="Entry conditions"
      hint="Trigger, risk rules and price levels"
      action={
        rr !== null && (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            Planned R:R {formatRR(rr)}
          </span>
        )
      }
    >
      <PointList
        values={form.entryConditions}
        onChange={(v) => update({ entryConditions: v })}
        placeholder="e.g. Sell stop below liquidity if price breaks"
      />

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {ENTRY_FIELDS.map(({ key, label, required }) => {
          const err = errors[`entry.${key}`];
          return (
            <Field key={key} id={fieldId(`entry.${key}`)} label={required ? `${label} *` : label} error={err}>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={form.entry[key]}
                error={err}
                onChange={(e) => patchEntry(key, e.target.value)}
              />
            </Field>
          );
        })}
      </div>
    </SectionCard>
  );
}

/* ---------- 3. Execution discipline ---------- */
export function DisciplineSection({ form, errors, update }) {
  const needsExplanation = form.executionDiscipline && form.executionDiscipline !== 'YES';

  return (
    <SectionCard step={3} title="Execution discipline" hint="Did you follow your trading plan?">
      <Field id={fieldId('executionDiscipline')} error={errors.executionDiscipline}>
        <Segmented
          options={[
            { value: 'YES', label: 'YES', active: BUY_ACTIVE },
            { value: 'NO', label: 'NO', active: SELL_ACTIVE },
            { value: 'PARTIALLY', label: 'PARTIALLY', active: AMBER_ACTIVE },
          ]}
          value={form.executionDiscipline}
          onChange={(v) => update({ executionDiscipline: v })}
        />
      </Field>

      {needsExplanation && (
        <Field
          id={fieldId('disciplineNote')}
          label="If not, explain why"
          error={errors.disciplineNote}
          className="mt-6"
        >
          <Textarea
            rows={3}
            maxLength={2000}
            placeholder="What did you deviate on, and why?"
            value={form.disciplineNote}
            error={errors.disciplineNote}
            onChange={(e) => update({ disciplineNote: e.target.value })}
          />
        </Field>
      )}
    </SectionCard>
  );
}

/* ---------- 6. Trade result ---------- */
const RESULT_NUMBERS = [
  { key: 'exitPrice', label: 'Exit price', placeholder: '0.00', min: 0 },
  { key: 'pnl', label: 'Actual P&L ($)', placeholder: 'Negative for a loss' },
  { key: 'actualRR', label: 'Actual R:R', placeholder: 'e.g. 2.5' },
  { key: 'tradeDurationMinutes', label: 'Duration (minutes)', placeholder: 'Optional', min: 0 },
];

export function ResultSection({ form, errors, update }) {
  return (
    <SectionCard step={6} title="Trade result">
      <Field id={fieldId('result')} error={errors.result}>
        <Segmented
          options={[
            { value: 'WIN', label: 'WIN', active: BUY_ACTIVE },
            { value: 'LOSS', label: 'LOSS', active: SELL_ACTIVE },
            { value: 'BREAKEVEN', label: 'BREAKEVEN', active: AMBER_ACTIVE },
          ]}
          value={form.result}
          onChange={(v) => update({ result: v })}
        />
      </Field>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RESULT_NUMBERS.map(({ key, label, placeholder, min }) => (
          <Field key={key} id={fieldId(key)} label={label} error={errors[key]}>
            <Input
              type="number"
              inputMode="decimal"
              step="any"
              min={min}
              placeholder={placeholder}
              value={form[key]}
              error={errors[key]}
              onChange={(e) => update({ [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
    </SectionCard>
  );
}

/* ---------- 7. Screenshots (uploads arrive in Phase 3) ---------- */
export function ScreenshotSection() {
  const slots = ['Before entry', 'Entry', 'Exit'];
  return (
    <SectionCard
      step={7}
      title="Trade screenshots"
      hint="Chart captures for each stage of the trade"
      action={
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Uploads in Phase 3
        </span>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {slots.map((label) => (
          <div
            key={label}
            className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 bg-slate-950/40 text-slate-500"
          >
            <ImagePlus className="h-6 w-6" />
            <span className="text-xs font-medium">{label}</span>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ---------- 8. Final notes ---------- */
export function NotesSection({ form, errors, update, strategies, onCreateStrategy }) {
  return (
    <SectionCard step={8} title="Final notes" hint="Reflection is where improvement happens">
      <Field id={fieldId('lessonLearned')} label="What did I learn from this trade?" error={errors.lessonLearned}>
        <Textarea
          rows={6}
          maxLength={5000}
          placeholder="What worked, what didn't, and what you would do differently next time."
          value={form.lessonLearned}
          onChange={(e) => update({ lessonLearned: e.target.value })}
        />
      </Field>

      <div className="mt-7 grid gap-6 md:grid-cols-2">
        <Field label="Mistake category">
          <Select value={form.mistakeCategory} onChange={(e) => update({ mistakeCategory: e.target.value })}>
            {MISTAKES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </Field>

        <Field label="Strategy used">
          <StrategyPicker
            value={form.strategy}
            strategies={strategies}
            onChange={(v) => update({ strategy: v })}
            onCreate={onCreateStrategy}
          />
        </Field>

        <Field label="Emotional state">
          <Select value={form.emotionalState} onChange={(e) => update({ emotionalState: e.target.value })}>
            {EMOTIONS.map((emo) => (
              <option key={emo} value={emo}>{emo}</option>
            ))}
          </Select>
        </Field>

        <Field label={`Confidence · ${form.confidence}/10`}>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={form.confidence}
            onChange={(e) => update({ confidence: Number(e.target.value) })}
            aria-label="Confidence level"
            className="mt-3 w-full accent-emerald-500"
          />
          <div className="flex justify-between text-[10px] text-slate-600">
            <span>Low</span>
            <span>High</span>
          </div>
        </Field>

        <Field label="Tags" hint="Press Enter or comma to add a tag" className="md:col-span-2">
          <TagInput value={form.tags} onChange={(tags) => update({ tags })} />
        </Field>
      </div>
    </SectionCard>
  );
}

function StrategyPicker({ value, strategies, onChange, onCreate }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    const created = await onCreate(trimmed);
    setSaving(false);
    if (created) {
      onChange(created._id);
      setName('');
      setAdding(false);
    }
  }

  if (adding) {
    return (
      <div className="flex gap-2">
        <Input
          autoFocus
          maxLength={60}
          placeholder="Strategy name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleCreate();
            }
            if (e.key === 'Escape') setAdding(false);
          }}
        />
        <Button onClick={handleCreate} loading={saving}>Add</Button>
        <Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">No strategy</option>
        {strategies.map((s) => (
          <option key={s._id} value={s._id}>{s.name}</option>
        ))}
      </Select>
      <Button variant="secondary" icon={Plus} onClick={() => setAdding(true)}>New</Button>
    </div>
  );
}

function TagInput({ value, onChange }) {
  const [draft, setDraft] = useState('');

  const addDraft = () => {
    const tag = draft.trim().replace(/,/g, '').slice(0, 30);
    if (tag && !value.includes(tag) && value.length < 15) onChange([...value, tag]);
    setDraft('');
  };

  return (
    <div className="input-base flex min-h-[42px] flex-wrap items-center gap-2">
      {value.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-200">
          {tag}
          <button
            type="button"
            onClick={() => onChange(value.filter((t) => t !== tag))}
            aria-label={`Remove tag ${tag}`}
            className="text-emerald-200/70 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addDraft();
          }
        }}
        onBlur={addDraft}
        placeholder={value.length ? '' : 'e.g. liquidity-sweep'}
        className="min-w-[120px] flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-600"
      />
    </div>
  );
}
