import axios from 'axios';
import { calculateOpportunityScore } from '../../utils/scoring.js';

const TEXT_SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.primaryType',
  'places.types',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.googleMapsUri',
  'places.addressComponents',
  'nextPageToken',
].join(',');

const buildQuery = ({ businessName, category, city, country }) =>
  [businessName, category, city, country].filter(Boolean).join(' ') || 'businesses';

const mapPlace = (place) => {
  const website = place.websiteUri || '';
  const components = place.addressComponents || [];
  const city =
    components.find((component) => component.types?.includes('locality'))?.longText ||
    components.find((component) => component.types?.includes('postal_town'))?.longText ||
    '';
  const country = components.find((component) => component.types?.includes('country'))?.longText || '';

  const record = {
    externalId: place.id || '',
    businessName: place.displayName?.text || 'Unknown business',
    category: (place.primaryType || place.types?.[0] || '').replace(/_/g, ' '),
    phone: place.nationalPhoneNumber || place.internationalPhoneNumber || '',
    email: '',
    website,
    address: place.formattedAddress || '',
    city,
    country,
    websiteStatus: website ? 'Has website' : 'No website',
    source: 'Google Places API',
    sourceUrl:
      place.googleMapsUri ||
      (place.id ? `https://www.google.com/maps/place/?q=place_id:${place.id}` : ''),
    sourceProvider: 'google_places',
    collectedAt: new Date(),
  };
  const { score, reasons } = calculateOpportunityScore(record);
  return { ...record, opportunityScore: score, scoreReasons: reasons };
};

const throwGoogleError = (error) => {
  const status = error.response?.status;
  const apiError = error.response?.data?.error;
  const code = apiError?.status;
  const message = apiError?.message || error.message || 'Google Places request failed.';

  if (status === 401 || status === 403 || code === 'PERMISSION_DENIED' || code === 'UNAUTHENTICATED') {
    const err = new Error(message);
    err.name = 'ProviderNotConfiguredError';
    throw err;
  }
  if (status === 429 || code === 'RESOURCE_EXHAUSTED') {
    throw new Error('Google Places quota or rate limit reached. Please retry later.');
  }
  throw new Error(`Google Places request failed${status ? ` (${status})` : ''}: ${message}`);
};

/**
 * Official Google Places API (New) provider using Text Search.
 * No page scraping is performed. Google-sourced records are flagged so exports
 * can comply with Google's storage and redistribution restrictions.
 */
export class GooglePlacesProvider {
  name = 'google_places';

  isConfigured() {
    return Boolean(process.env.GOOGLE_PLACES_API_KEY);
  }

  async search({ businessName, category, city, country, limit = 20 }) {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) {
      const err = new Error('Google Places API key is not configured.');
      err.name = 'ProviderNotConfiguredError';
      throw err;
    }

    const query = buildQuery({ businessName, category, city, country });
    const max = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const places = [];
    let pageToken = '';

    while (places.length < max) {
      const body = {
        textQuery: query,
        languageCode: 'en',
        pageSize: Math.min(20, max - places.length),
        ...(pageToken ? { pageToken } : {}),
      };

      let data;
      try {
        const response = await axios.post(TEXT_SEARCH_URL, body, {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': key,
            'X-Goog-FieldMask': FIELD_MASK,
          },
          timeout: 20000,
        });
        data = response.data;
      } catch (error) {
        throwGoogleError(error);
      }

      const batch = data.places || [];
      places.push(...batch);
      pageToken = data.nextPageToken || '';
      if (!pageToken || batch.length === 0) break;
    }

    const results = places.slice(0, max).map(mapPlace);

    return {
      results,
      provider: this.name,
      warnings: [
        'Google Places data is displayed with provider attribution and is excluded from exports unless explicitly allowed, in line with Google usage terms.',
      ],
      attribution: 'Powered by Google',
    };
  }
}

export default GooglePlacesProvider;
