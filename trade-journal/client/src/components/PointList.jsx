import { Plus, X } from 'lucide-react';
import { cn } from '../lib/cn.js';
import { MAX_POINTS } from '../lib/tradeForm.js';

/**
 * Numbered, editable list of points (max 5).
 * Add appends a point. Remove deletes it, keeping at least one input visible.
 */
export default function PointList({ values, onChange, placeholder, id }) {
  const update = (index, text) =>
    onChange(values.map((v, i) => (i === index ? text : v)));

  const remove = (index) => {
    const next = values.filter((_, i) => i !== index);
    onChange(next.length ? next : ['']);
  };

  const add = () => {
    if (values.length < MAX_POINTS) onChange([...values, '']);
  };

  return (
    <div id={id} className="space-y-2.5">
      {values.map((value, i) => (
        <div key={i} className="flex items-start gap-3">
          <span className="mt-2.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-semibold text-emerald-300">
            {i + 1}
          </span>
          <textarea
            rows={1}
            value={value}
            maxLength={500}
            placeholder={placeholder}
            aria-label={`Point ${i + 1}`}
            onChange={(e) => update(i, e.target.value)}
            className={cn('input-base min-h-[42px] resize-y leading-relaxed')}
          />
          <button
            type="button"
            onClick={() => remove(i)}
            aria-label={`Remove point ${i + 1}`}
            className="mt-2.5 text-slate-600 transition hover:text-rose-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}

      {values.length < MAX_POINTS && (
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
        >
          <Plus className="h-3.5 w-3.5" />
          Add point ({values.length}/{MAX_POINTS})
        </button>
      )}
    </div>
  );
}
