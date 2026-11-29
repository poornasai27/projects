import mongoose from 'mongoose';
import {
  SESSIONS, DIRECTIONS, TIMEFRAMES, DISCIPLINE,
  RESULTS, SCREENSHOT_TYPES, EMOTIONS, MISTAKES,
} from '../utils/constants.js';

// Drafts may be partial; final trades must be complete.
const isFinal = function () {
  return this.status === 'final';
};

const pointList = (max = 5) => ({
  type: [{ type: String, trim: true, maxlength: 500 }],
  validate: [(arr) => arr.length <= max, `Maximum ${max} points`],
  default: [],
});

const screenshotSchema = new mongoose.Schema(
  {
    type: { type: String, enum: SCREENSHOT_TYPES, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true }, // Cloudinary id, needed for deletion (Phase 3)
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const tradeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tradeNumber: { type: Number, required: true, min: 1 },

    // Trade information
    date: { type: Date, required: true, default: Date.now, index: true },
    session: { type: String, enum: SESSIONS, required: isFinal },
    instrument: { type: String, uppercase: true, trim: true, maxlength: 20, default: '' },
    direction: { type: String, enum: DIRECTIONS, required: isFinal },
    timeframe: { type: String, enum: TIMEFRAMES, required: isFinal },

    // 1. Pre-trade analysis
    preTradeAnalysis: pointList(5),

    // 2. Entry conditions + price levels
    entryConditions: pointList(5),
    entry: {
      entryPrice: { type: Number, min: 0 },
      stopLoss: { type: Number, min: 0 },
      takeProfit: { type: Number, min: 0 },
      riskAmount: { type: Number, min: 0 },
      positionSize: { type: Number, min: 0 },
    },

    // 3. Execution discipline
    executionDiscipline: { type: String, enum: DISCIPLINE, required: isFinal },
    disciplineNote: { type: String, trim: true, maxlength: 2000, default: '' },

    // 4 & 5. Good / bad decisions
    goodDecisions: pointList(5),
    badDecisions: pointList(5),

    // 6. Result
    result: { type: String, enum: RESULTS, required: isFinal },
    exitPrice: { type: Number, min: 0 },
    pnl: { type: Number, default: 0 },          // actual P&L in account currency
    actualRR: { type: Number },                 // user-entered R:R (negative allowed for losses)
    rMultiple: { type: Number },                // computed from prices on the server
    tradeDurationMinutes: { type: Number, min: 0 },

    // 7. Screenshots
    screenshots: { type: [screenshotSchema], default: [] },

    // 8. Final notes
    lessonLearned: { type: String, trim: true, maxlength: 5000, default: '' },
    mistakeCategory: { type: String, enum: MISTAKES, default: 'None' },
    strategy: { type: mongoose.Schema.Types.ObjectId, ref: 'Strategy', default: null },
    tags: { type: [String], default: [] },
    emotionalState: { type: String, enum: EMOTIONS, default: 'Neutral' },
    confidence: { type: Number, min: 1, max: 10, default: 5 },

    status: { type: String, enum: ['draft', 'final'], default: 'final', index: true },
  },
  { timestamps: true }
);

// One trade number per user, enforced by the database
tradeSchema.index({ user: 1, tradeNumber: 1 }, { unique: true });
tradeSchema.index({ user: 1, date: -1 });

export default mongoose.model('Trade', tradeSchema);
