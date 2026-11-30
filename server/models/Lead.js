import mongoose from 'mongoose';

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Interested',
  'Follow-up',
  'Converted',
  'Not Interested',
];

const leadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: 200,
    },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 160,
      default: '',
      match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    website: { type: String, trim: true, maxlength: 500, default: '' },
    address: { type: String, trim: true, maxlength: 400, default: '' },
    city: { type: String, trim: true, maxlength: 120, default: '' },
    country: { type: String, trim: true, maxlength: 120, default: '' },
    category: { type: String, trim: true, maxlength: 160, default: '' },
    source: { type: String, trim: true, maxlength: 120, default: '' },
    sourceUrl: { type: String, trim: true, maxlength: 800, default: '' },
    sourceProvider: { type: String, trim: true, maxlength: 80, default: 'manual' },
    collectedAt: { type: Date, default: Date.now },
    websiteStatus: {
      type: String,
      enum: ['No website', 'Has website', 'Unknown'],
      default: 'Unknown',
    },
    websiteScore: { type: Number, min: 0, max: 100, default: null },
    opportunityScore: { type: Number, min: 0, max: 100, default: null },
    scoreReasons: { type: [String], default: [] },
    leadStatus: { type: String, enum: LEAD_STATUSES, default: 'New', index: true },
    notes: { type: String, maxlength: 5000, default: '' },
  },
  { timestamps: true }
);

leadSchema.index({ userId: 1, businessName: 1, phone: 1 });
leadSchema.index({ userId: 1, createdAt: -1 });
leadSchema.index({ userId: 1, category: 1 });

leadSchema.virtual('priority').get(function () {
  if (this.opportunityScore == null) return 'Unscored';
  if (this.opportunityScore >= 80) return 'High';
  if (this.opportunityScore >= 50) return 'Medium';
  return 'Low';
});

leadSchema.set('toJSON', { virtuals: true });
leadSchema.set('toObject', { virtuals: true });

export default mongoose.model('Lead', leadSchema);
