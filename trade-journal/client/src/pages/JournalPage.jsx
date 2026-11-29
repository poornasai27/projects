import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { tradeApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  Button, Card, EmptyState, Input, Modal, PageHeader, Segmented, Select, Spinner,
} from '../components/ui.jsx';
import TradeCard from '../components/TradeCard.jsx';
import { cn } from '../lib/cn.js';
import { formatTradeNo } from '../lib/format.js';

const PAGE_SIZE = 9;

const RESULT_FILTERS = [
  { value: '', label: 'All' },
  { value: 'WIN', label: 'Wins', active: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' },
  { value: 'LOSS', label: 'Losses', active: 'border-rose-500/50 bg-rose-500/15 text-rose-300' },
  { value: 'BREAKEVEN', label: 'Breakeven', active: 'border-amber-500/50 bg-amber-500/15 text-amber-300' },
];

export default function JournalPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState(null);

  // Debounce the search box so we don't fire a request per keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    tradeApi
      .list({ page, limit: PAGE_SIZE, sort, result, search })
      .then((res) => { if (active) setData(res); })
      .catch((err) => { if (active) toast.error(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, sort, result, search, refreshKey, toast]);

  const hasFilters = Boolean(search || result);
  const { total, pages } = data.pagination;

  const changeResult = (value) => { setResult(value); setPage(1); };
  const changeSort = (value) => { setSort(value); setPage(1); };
  const clearFilters = () => { setSearchInput(''); setResult(''); setPage(1); };

  async function confirmDelete() {
    setDeleting(true);
    try {
      await tradeApi.remove(pendingDelete._id);
      toast.success(`Trade ${formatTradeNo(pendingDelete.tradeNumber)} deleted`);
      setPendingDelete(null);
      // If this was the last item on a later page, step back one page
      if (data.items.length === 1 && page > 1) setPage((p) => p - 1);
      else setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleDuplicate(trade) {
    setDuplicatingId(trade._id);
    try {
      const { trade: copy } = await tradeApi.duplicate(trade._id);
      toast.success(`Template created as ${formatTradeNo(copy.tradeNumber)}`);
      navigate(`/trades/${copy._id}/edit`);
    } catch (err) {
      toast.error(err.message);
      setDuplicatingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your journal"
        title="Trade journal"
        subtitle={`${total} ${total === 1 ? 'trade' : 'trades'} recorded`}
        actions={
          <Button icon={Plus} onClick={() => navigate('/trades/new')}>
            New trade
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            className="pl-10"
            placeholder="Search trade # or notes"
            aria-label="Search trades"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto">
          <Segmented options={RESULT_FILTERS} value={result} onChange={changeResult} />
        </div>
        <Select
          className="md:ml-auto md:w-44"
          aria-label="Sort trades"
          value={sort}
          onChange={(e) => changeSort(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </Select>
      </Card>

      {loading && data.items.length === 0 ? (
        <Spinner label="Loading your journal…" />
      ) : data.items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title="No trades match these filters"
            description="Try a different keyword or clear the result filter."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            icon={BookOpen}
            title="Your journal is empty"
            description="Record your first trade. Your entries are saved as drafts while you write."
            action={<Button icon={Plus} onClick={() => navigate('/trades/new')}>Create first trade</Button>}
          />
        )
      ) : (
        <div className={cn('grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3', loading && 'opacity-60')}>
          {data.items.map((trade) => (
            <TradeCard
              key={trade._id}
              trade={trade}
              onDelete={setPendingDelete}
              onDuplicate={handleDuplicate}
              duplicating={duplicatingId === trade._id}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronLeft}
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-400">
            Page {page} of {pages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => !deleting && setPendingDelete(null)}
        title="Delete this trade?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingDelete(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Delete trade
            </Button>
          </>
        }
      >
        <p>
          {pendingDelete && formatTradeNo(pendingDelete.tradeNumber)} and all of its notes will be
          permanently removed. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
