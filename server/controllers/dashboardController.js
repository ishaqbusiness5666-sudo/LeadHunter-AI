import Lead from '../models/Lead.js';
import Search from '../models/Search.js';
import WebsiteAudit from '../models/WebsiteAudit.js';
import Outreach from '../models/Outreach.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [statusAgg, total, highOpportunity, noWebsite, websitesAnalyzed, categoryAgg, oppAgg, overTime] =
    await Promise.all([
      Lead.aggregate([
        { $match: { userId } },
        { $group: { _id: '$leadStatus', count: { $sum: 1 } } },
      ]),
      Lead.countDocuments({ userId }),
      Lead.countDocuments({ userId, opportunityScore: { $gte: 80 } }),
      Lead.countDocuments({ userId, websiteStatus: 'No website' }),
      WebsiteAudit.countDocuments({ userId }),
      Lead.aggregate([
        { $match: { userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Lead.aggregate([
        { $match: { userId, opportunityScore: { $ne: null } } },
        {
          $bucket: {
            groupBy: '$opportunityScore',
            boundaries: [0, 50, 80, 101],
            default: 'Unscored',
            output: { count: { $sum: 1 } },
          },
        },
      ]),
      Lead.aggregate([
        {
          $match: {
            userId,
            createdAt: { $gte: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const statusDistribution = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

  const bucketLabels = { 0: 'Low (0-49)', 50: 'Medium (50-79)', 80: 'High (80-100)' };
  const opportunityDistribution = [
    { name: 'Low (0-49)', value: 0 },
    { name: 'Medium (50-79)', value: 0 },
    { name: 'High (80-100)', value: 0 },
  ];
  oppAgg.forEach((b) => {
    const label = bucketLabels[b._id];
    const target = opportunityDistribution.find((o) => o.name === label);
    if (target) target.value = b.count;
  });

  const days = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    days.push({ date: d, count: overTime.find((o) => o._id === d)?.count || 0 });
  }

  res.json({
    stats: {
      totalLeads: total,
      newLeads: statusMap.New || 0,
      contacted: statusMap.Contacted || 0,
      interested: statusMap.Interested || 0,
      converted: statusMap.Converted || 0,
      highOpportunity,
      noWebsite,
      websitesAnalyzed,
    },
    charts: {
      leadsOverTime: days,
      statusDistribution,
      categoryDistribution: categoryAgg.map((c) => ({ name: c._id || 'Uncategorised', value: c.count })),
      opportunityDistribution,
    },
  });
});

export const recentLeads = asyncHandler(async (req, res) => {
  const leads = await Lead.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  res.json({ leads });
});

export const recentSearches = asyncHandler(async (req, res) => {
  const searches = await Search.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean();
  res.json({ searches });
});

export const activity = asyncHandler(async (req, res) => {
  const [leads, audits, outreaches] = await Promise.all([
    Lead.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    WebsiteAudit.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    Outreach.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const items = [
    ...leads.map((l) => ({
      type: 'lead',
      title: `Saved lead: ${l.businessName}`,
      detail: l.category || l.city || 'Lead added',
      at: l.createdAt,
    })),
    ...audits.map((a) => ({
      type: 'audit',
      title: 'Website analyzed',
      detail: `${a.url || 'Website'} scored ${a.overallScore ?? '—'}/100`,
      at: a.createdAt,
    })),
    ...outreaches.map((o) => ({
      type: 'outreach',
      title: `${o.messageType} generated`,
      detail: `${o.tone} tone · ${o.source}`,
      at: o.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 8);

  res.json({ activity: items });
});

export default { getStats, recentLeads, recentSearches, activity };
