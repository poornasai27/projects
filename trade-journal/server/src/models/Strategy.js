import mongoose from 'mongoose';

const strategySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#22c55e' },
  },
  { timestamps: true }
);

strategySchema.index({ user: 1, name: 1 }, { unique: true });

export default mongoose.model('Strategy', strategySchema);
