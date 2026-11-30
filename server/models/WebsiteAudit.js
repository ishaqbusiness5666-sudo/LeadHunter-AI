import mongoose from 'mongoose';

const websiteAuditSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    url: { type: String, trim: true, default: '' },
    performance: { type: Number, min: 0, max: 100, default: null },
    accessibility: { type: Number, min: 0, max: 100, default: null },
    seo: { type: Number, min: 0, max: 100, default: null },
    bestPractices: { type: Number, min: 0, max: 100, default: null },
    mobileFriendly: { type: Boolean, default: null },
    overallScore: { type: Number, min: 0, max: 100, default: null },
    metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    findings: { type: [String], default: [] },
    recommendations: { type: [String], default: [] },
    source: { type: String, default: 'heuristic' },
  },
  { timestamps: true }
);

websiteAuditSchema.index({ userId: 1, leadId: 1, createdAt: -1 });

export default mongoose.model('WebsiteAudit', websiteAuditSchema);
