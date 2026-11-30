import mongoose from 'mongoose';

const searchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    location: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: '' },
    businessName: { type: String, trim: true, default: '' },
    filters: { type: mongoose.Schema.Types.Mixed, default: {} },
    provider: { type: String, trim: true, default: '' },
    resultCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

searchSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Search', searchSchema);
