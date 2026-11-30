import Search from '../models/Search.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchBusinesses, availableProviders } from '../services/search/index.js';

export const search = asyncHandler(async (req, res) => {
  const { country, city, category, businessName, websiteStatus, minOpportunity, limit } = req.body;

  if (!city && !country && !businessName && !category) {
    res.status(400);
    throw new Error('Provide at least a location, category or business name to search.');
  }

  const filters = {
    country: country?.trim() || '',
    city: city?.trim() || '',
    category: category?.trim() || '',
    businessName: businessName?.trim() || '',
    websiteStatus: websiteStatus || 'Any',
    minOpportunity: Number(minOpportunity) || 0,
    limit: Math.min(Math.max(Number(limit) || 20, 1), 50),
  };

  const response = await searchBusinesses(filters);

  await Search.create({
    userId: req.user._id,
    location: [filters.city, filters.country].filter(Boolean).join(', '),
    city: filters.city,
    country: filters.country,
    category: filters.category,
    businessName: filters.businessName,
    filters,
    provider: response.provider,
    resultCount: response.count,
  });

  res.json({
    ...response,
    filters,
    providers: availableProviders(),
    searchedAt: new Date().toISOString(),
  });
});

export const searchHistory = asyncHandler(async (req, res) => {
  const searches = await Search.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  res.json({ searches });
});

export const getSearch = asyncHandler(async (req, res) => {
  const searchDoc = await Search.findOne({ _id: req.params.id, userId: req.user._id });
  if (!searchDoc) {
    res.status(404);
    throw new Error('Search not found.');
  }
  res.json({ search: searchDoc });
});

export default { search, searchHistory, getSearch };
