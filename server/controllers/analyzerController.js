import Lead from '../models/Lead.js';
import WebsiteAudit from '../models/WebsiteAudit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { analyzeWebsite } from '../services/analyzer/index.js';
import { calculateOpportunityScore } from '../utils/scoring.js';

export const analyzeLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.leadId, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  if (!lead.website) {
    res.status(400);
    throw new Error('This lead does not have a website to analyze.');
  }

  const result = await analyzeWebsite(lead.website);
  const audit = await WebsiteAudit.create({
    userId: req.user._id,
    leadId: lead._id,
    ...result,
  });

  lead.websiteStatus = 'Has website';
  lead.websiteScore = result.overallScore;
  const { score, reasons } = calculateOpportunityScore(lead.toObject(), audit.toObject());
  lead.opportunityScore = score;
  lead.scoreReasons = reasons;
  await lead.save();

  res.status(201).json({ audit, lead });
});

export const getAudit = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.leadId, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const audit = await WebsiteAudit.findOne({ userId: req.user._id, leadId: lead._id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ audit, lead });
});

export default { analyzeLead, getAudit };
