import { GooglePlacesProvider } from './GooglePlacesProvider.js';
import { DemoDataProvider } from './DemoDataProvider.js';

const providers = [new GooglePlacesProvider(), new DemoDataProvider()];

export const getDiscoveryProvider = () => {
  const configured = providers.find((p) => p.isConfigured());
  return configured || null;
};

export const availableProviders = () =>
  providers.map((p) => ({ name: p.name, configured: p.isConfigured() }));

const dedupe = (results) => {
  const seen = new Set();
  return results.filter((r) => {
    const key = (r.externalId || `${r.businessName}|${r.phone}`).toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const searchBusinesses = async (filters) => {
  const provider = getDiscoveryProvider();
  if (!provider) {
    const err = new Error(
      'No business discovery provider is configured. Add GOOGLE_PLACES_API_KEY (official API) or set ALLOW_DEMO_DATA=true to explore with labelled sample data.'
    );
    err.name = 'ProviderNotConfiguredError';
    throw err;
  }

  const response = await provider.search(filters);
  let results = dedupe(response.results || []);

  if (filters.websiteStatus === 'No website') {
    results = results.filter((r) => r.websiteStatus === 'No website');
  } else if (filters.websiteStatus === 'Has website') {
    results = results.filter((r) => r.websiteStatus === 'Has website');
  }

  const minOpportunity = Number(filters.minOpportunity) || 0;
  results = results.filter((r) => (r.opportunityScore ?? 0) >= minOpportunity);

  return {
    results,
    provider: response.provider,
    warnings: response.warnings || [],
    attribution: response.attribution || '',
    count: results.length,
  };
};

export default { searchBusinesses, getDiscoveryProvider, availableProviders };
