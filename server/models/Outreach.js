import mongoose from 'mongoose';

export const MESSAGE_TYPES = [
  'Professional email',
  'WhatsApp message',
  'Website redesign proposal',
  'Short introduction',
  'Follow-up message',
];

const outreachSchema = new mongoose.Schema(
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
    messageType: { type: String, enum: MESSAGE_TYPES, required: true },
    tone: { type: String, trim: true, default: 'Professional' },
    subject: { type: String, trim: true, default: '' },
    generatedContent: { type: String, required: true },
    source: { type: String, default: 'ai' },
  },
  { timestamps: true }
);

outreachSchema.index({ userId: 1, leadId: 1, createdAt: -1 });

export default mongoose.model('Outreach', outreachSchema);
