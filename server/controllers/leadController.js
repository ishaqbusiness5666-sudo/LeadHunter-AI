import Lead, { LEAD_STATUSES } from '../models/Lead.js';
import WebsiteAudit from '../models/WebsiteAudit.js';
import Outreach from '../models/Outreach.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOpportunityScore } from '../utils/scoring.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickLeadFields = (body) => {
  const allowed = [
    'businessName',
    'phone',
    'email',
    'website',
    'address',
    'city',
    'country',
    'category',
    'source',
    'sourceUrl',
    'sourceProvider',
    'collectedAt',
    'websiteStatus',
    'websiteScore',
    'opportunityScore',
    'scoreReasons',
    'leadStatus',
    'notes',
  ];
  return allowed.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key];
    return acc;
  }, {});
};

const buildFilters = (userId, query) => {
  const filters = { userId };
  if (query.status && LEAD_STATUSES.includes(query.status)) filters.leadStatus = query.status;
  if (query.websiteStatus) filters.websiteStatus = query.websiteStatus;
  if (query.category) filters.category = new RegExp(escapeRegex(query.category), 'i');
  if (query.minOpportunity) filters.opportunityScore = { $gte: Number(query.minOpportunity) };
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filters.$or = [
      { businessName: rx },
      { email: rx },
      { phone: rx },
      { website: rx },
      { city: rx },
      { category: rx },
    ];
  }
  return filters;
};

export const listLeads = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
  const sortMap = {
    recent: { createdAt: -1 },
    oldest: { createdAt: 1 },
    score: { opportunityScore: -1 },
    name: { businessName: 1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.recent;
  const filters = buildFilters(req.user._id, req.query);

  const [leads, total] = await Promise.all([
    Lead.find(filters)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filters),
  ]);

  res.json({
    leads,
    pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
  });
});

export const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const [audits, outreach] = await Promise.all([
    WebsiteAudit.find({ userId: req.user._id, leadId: lead._id }).sort({ createdAt: -1 }).lean(),
    Outreach.find({ userId: req.user._id, leadId: lead._id }).sort({ createdAt: -1 }).lean(),
  ]);
  res.json({ lead, audits, outreach });
});

export const createLead = asyncHandler(async (req, res) => {
  const data = pickLeadFields(req.body);
  if (!data.businessName) {
    res.status(400);
    throw new Error('Business name is required.');
  }

  const duplicateQuery = {
    userId: req.user._id,
    businessName: data.businessName,
  };
  if (data.phone) duplicateQuery.phone = data.phone;
  else if (data.website) duplicateQuery.website = data.website;

  const existing = await Lead.findOne(duplicateQuery);
  if (existing) {
    return res.status(200).json({ lead: existing, duplicate: true, message: 'This lead is already saved.' });
  }

  if (data.opportunityScore == null && data.websiteStatus) {
    const { score, reasons } = calculateOpportunityScore(data);
    data.opportunityScore = score;
    data.scoreReasons = reasons;
  }

  const lead = await Lead.create({ ...data, userId: req.user._id });
  res.status(201).json({ lead, duplicate: false });
});

export const bulkCreateLeads = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body.leads) ? req.body.leads : [];
  if (!items.length) {
    res.status(400);
    throw new Error('No leads were provided.');
  }
  if (items.length > 100) {
    res.status(400);
    throw new Error('You can save up to 100 leads at a time.');
  }

  const saved = [];
  let skipped = 0;
  for (const item of items) {
    const data = pickLeadFields(item);
    if (!data.businessName) {
      skipped += 1;
      continue;
    }
    const duplicateQuery = { userId: req.user._id, businessName: data.businessName };
    if (data.phone) duplicateQuery.phone = data.phone;
    else if (data.website) duplicateQuery.website = data.website;
    const existing = await Lead.findOne(duplicateQuery);
    if (existing) {
      skipped += 1;
      continue;
    }
    if (data.opportunityScore == null && data.websiteStatus) {
      const { score, reasons } = calculateOpportunityScore(data);
      data.opportunityScore = score;
      data.scoreReasons = reasons;
    }
    saved.push(await Lead.create({ ...data, userId: req.user._id }));
  }

  res.status(201).json({ leads: saved, savedCount: saved.length, skipped });
});

export const updateLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const data = pickLeadFields(req.body);
  if (data.leadStatus && !LEAD_STATUSES.includes(data.leadStatus)) {
    res.status(400);
    throw new Error('Invalid lead status.');
  }
  Object.assign(lead, data);
  await lead.save();
  res.json({ lead });
});

export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  await Promise.all([
    WebsiteAudit.deleteMany({ userId: req.user._id, leadId: lead._id }),
    Outreach.deleteMany({ userId: req.user._id, leadId: lead._id }),
  ]);
  res.json({ message: 'Lead deleted.' });
});

export const bulkDeleteLeads = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 200) : [];
  if (!ids.length) {
    res.status(400);
    throw new Error('No lead ids were provided.');
  }
  const result = await Lead.deleteMany({ _id: { $in: ids }, userId: req.user._id });
  await Promise.all([
    WebsiteAudit.deleteMany({ userId: req.user._id, leadId: { $in: ids } }),
    Outreach.deleteMany({ userId: req.user._id, leadId: { $in: ids } }),
  ]);
  res.json({ message: `${result.deletedCount} lead(s) deleted.` });
});

export default {
  listLeads,
  getLead,
  createLead,
  bulkCreateLeads,
  updateLead,
  deleteLead,
  bulkDeleteLeads,
};
