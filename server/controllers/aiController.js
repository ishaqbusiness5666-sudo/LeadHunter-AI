import Lead from '../models/Lead.js';
import WebsiteAudit from '../models/WebsiteAudit.js';
import Outreach, { MESSAGE_TYPES } from '../models/Outreach.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOpportunityScore, priorityFor } from '../utils/scoring.js';
import { generateCompletion, isAIConfigured } from '../services/ai/index.js';
import { buildOutreachPrompt } from '../services/ai/promptTemplates.js';

export const aiStatus = asyncHandler(async (_req, res) => {
  res.json({ configured: isAIConfigured() });
});

export const scoreLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.leadId, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const audit = await WebsiteAudit.findOne({ userId: req.user._id, leadId: lead._id })
    .sort({ createdAt: -1 })
    .lean();

  if (req.body.manualScore !== undefined) {
    const manual = Number(req.body.manualScore);
    if (Number.isNaN(manual) || manual < 0 || manual > 100) {
      res.status(400);
      throw new Error('Manual score must be between 0 and 100.');
    }
    lead.opportunityScore = manual;
    lead.scoreReasons = ['Score adjusted manually by the user.'];
  } else {
    const { score, reasons } = calculateOpportunityScore(lead.toObject(), audit);
    lead.opportunityScore = score;
    lead.scoreReasons = reasons;
  }

  await lead.save();
  res.json({
    lead,
    score: lead.opportunityScore,
    reasons: lead.scoreReasons,
    priority: priorityFor(lead.opportunityScore),
    usesAudit: Boolean(audit),
  });
});

export const generateOutreach = asyncHandler(async (req, res) => {
  const { messageType, tone, services } = req.body;
  if (!MESSAGE_TYPES.includes(messageType)) {
    res.status(400);
    throw new Error('Select a valid message type.');
  }

  const lead = await Lead.findOne({ _id: req.params.leadId, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const audit = await WebsiteAudit.findOne({ userId: req.user._id, leadId: lead._id })
    .sort({ createdAt: -1 })
    .lean();

  const prompt = buildOutreachPrompt({
    lead: lead.toObject(),
    audit,
    messageType,
    tone: tone || 'Professional',
    services: Array.isArray(services) && services.length ? services : req.user.services,
    userName: req.user.name,
  });

  const { content, provider, model } = await generateCompletion({
    system:
      'You are an experienced web development consultant who writes natural, honest, non-spammy outreach. Never fabricate facts.',
    prompt,
    temperature: 0.7,
  });

  const subjectMatch = content.match(/^subject:\s*(.+)$/im);
  const outreach = await Outreach.create({
    userId: req.user._id,
    leadId: lead._id,
    messageType,
    tone: tone || 'Professional',
    subject: subjectMatch ? subjectMatch[1].trim() : '',
    generatedContent: content,
    source: provider,
  });

  res.status(201).json({ outreach, provider, model, aiConfigured: true });
});

export const outreachHistory = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.leadId, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const items = await Outreach.find({ userId: req.user._id, leadId: lead._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  res.json({ outreach: items });
});

export default { aiStatus, scoreLead, generateOutreach, outreachHistory };
