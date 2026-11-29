// Mirrors server/src/utils/constants.js. Keep the two in sync.
export const SESSIONS = ['Asia', 'London', 'New York'];
export const DIRECTIONS = ['BUY', 'SELL'];
export const TIMEFRAMES = ['1M', '5M', '15M', '30M', '1H', '4H', 'Daily'];
export const DISCIPLINE = ['YES', 'NO', 'PARTIALLY'];
export const RESULTS = ['WIN', 'LOSS', 'BREAKEVEN'];
export const EMOTIONS = ['Calm', 'Confident', 'Neutral', 'Anxious', 'FOMO', 'Greedy', 'Fearful', 'Frustrated'];
export const MISTAKES = [
  'None', 'Early entry', 'Late entry', 'Moved stop loss', 'Oversized position',
  'Exited too early', 'Held too long', 'Revenge trade', 'Ignored plan', 'Other',
];

export const RESULT_STYLES = {
  WIN: {
    label: 'WIN',
    badge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    dot: 'bg-emerald-400',
    bar: 'bg-emerald-500',
    text: 'text-emerald-400',
  },
  LOSS: {
    label: 'LOSS',
    badge: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    dot: 'bg-rose-400',
    bar: 'bg-rose-500',
    text: 'text-rose-400',
  },
  BREAKEVEN: {
    label: 'BREAKEVEN',
    badge: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400',
    bar: 'bg-amber-500',
    text: 'text-amber-300',
  },
};

export const DIRECTION_STYLES = {
  BUY: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  SELL: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

export const DISCIPLINE_STYLES = {
  YES: 'text-emerald-400',
  NO: 'text-rose-400',
  PARTIALLY: 'text-amber-300',
};
