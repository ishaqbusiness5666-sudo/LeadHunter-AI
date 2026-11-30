import Lead from '../models/Lead.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toCSV, toExcel, toJSON, resolveFields } from '../services/export/index.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildQuery = (userId, query) => {
  const filters = { userId };
  if (query.ids) {
    const ids = String(query.ids)
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
      .slice(0, 500);
    if (ids.length) filters._id = { $in: ids };
  }
  if (query.status) filters.leadStatus = query.status;
  if (query.websiteStatus) filters.websiteStatus = query.websiteStatus;
  if (query.category) filters.category = new RegExp(escapeRegex(query.category), 'i');
  if (query.minOpportunity) filters.opportunityScore = { $gte: Number(query.minOpportunity) };
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filters.$or = [{ businessName: rx }, { email: rx }, { city: rx }, { category: rx }];
  }
  return filters;
};

const getLeads = async (req) => {
  const filters = buildQuery(req.user._id, req.query);
  const includeGoogle = String(req.query.includeGoogle) === 'true';
  const total = await Lead.countDocuments(filters);
  const effective = includeGoogle ? filters : { ...filters, sourceProvider: { $ne: 'google_places' } };
  const leads = await Lead.find(effective).sort({ createdAt: -1 }).limit(5000).lean();
  return { leads, excluded: Math.max(total - leads.length, 0), includeGoogle };
};

const stamp = () => new Date().toISOString().slice(0, 10);

export const exportLeads = (format) => asyncHandler(async (req, res) => {
  const { leads, excluded } = await getLeads(req);
  if (!leads.length) {
    res.status(404);
    throw new Error(
      excluded
        ? 'The matching leads are Google-sourced and excluded from export by default. Re-run with Google records allowed if your agreement permits it.'
        : 'No leads matched this export.'
    );
  }
  const fields = resolveFields(req.query.fields);
  res.setHeader('X-Excluded-Count', String(excluded));

  if (format === 'csv') {
    const csv = toCSV(leads, fields);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="leadhunter-leads-${stamp()}.csv"`);
    return res.send(csv);
  }

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="leadhunter-leads-${stamp()}.json"`);
    return res.send(toJSON(leads, fields));
  }

  if (format === 'excel') {
    const buffer = await toExcel(leads, fields);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="leadhunter-leads-${stamp()}.xlsx"`);
    return res.send(Buffer.from(buffer));
  }

  res.status(400);
  throw new Error('Unsupported export format.');
});

export const exportCSV = exportLeads('csv');
export const exportExcel = exportLeads('excel');
export const exportJSON = exportLeads('json');

export default { exportCSV, exportExcel, exportJSON };
