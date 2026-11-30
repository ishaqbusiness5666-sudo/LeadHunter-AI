import { calculateOpportunityScore } from '../../utils/scoring.js';

const PREFIXES = [
  'Golden',
  'Prime',
  'Urban',
  'Royal',
  'Green',
  'Blue',
  'Sunrise',
  'Crescent',
  'Metro',
  'Harbor',
  'Summit',
  'Silver',
];

const SUFFIX_BY_CATEGORY = {
  restaurant: ['Kitchen', 'Grill', 'Bistro', 'Diner'],
  cafe: ['Coffee House', 'Cafe', 'Roasters', 'Brew Bar'],
  gym: ['Fitness Studio', 'Gym', 'Strength Club'],
  dental: ['Dental Care', 'Dental Clinic', 'Smile Studio'],
  hospital: ['Medical Center', 'Hospital', 'Health Clinic'],
  'real estate': ['Realty', 'Properties', 'Estate Agency'],
  hotel: ['Hotel', 'Suites', 'Inn'],
  school: ['Academy', 'School', 'Learning Center'],
  salon: ['Beauty Salon', 'Studio', 'Spa'],
  clothing: ['Boutique', 'Apparel', 'Fashions'],
  'car dealer': ['Motors', 'Auto Gallery', 'Car Center'],
  travel: ['Travels', 'Tours', 'Travel Agency'],
  construction: ['Constructions', 'Builders', 'Contractors'],
  default: ['Group', 'Company', 'Trading Co.'],
};

const pickSuffixes = (category) => {
  const key = Object.keys(SUFFIX_BY_CATEGORY).find((k) => category.toLowerCase().includes(k));
  return SUFFIX_BY_CATEGORY[key || 'default'];
};

const CATEGORY_LABELS = {
  restaurant: 'Restaurants',
  cafe: 'Cafes',
  gym: 'Gyms',
  dental: 'Dental clinics',
  hospital: 'Hospitals',
  'real estate': 'Real estate agencies',
  hotel: 'Hotels',
  school: 'Schools',
  salon: 'Beauty salons',
  clothing: 'Clothing stores',
  'car dealer': 'Car dealerships',
  travel: 'Travel agencies',
  construction: 'Construction companies',
};

const normaliseCategory = (category) => {
  const found = Object.keys(CATEGORY_LABELS).find((k) => category.toLowerCase().includes(k));
  return found ? CATEGORY_LABELS[found] : category;
};

/**
 * DemoDataProvider returns clearly-labelled sample records so the product can be
 * explored without a licensed discovery API. It never claims to be real data.
 */
export class DemoDataProvider {
  name = 'demo';

  isConfigured() {
    if (process.env.ALLOW_DEMO_DATA === 'true') return true;
    if (process.env.ALLOW_DEMO_DATA === 'false') return false;
    // In development the labelled demo dataset is available by default so the
    // product can be explored without a licensed provider. Never in production.
    return process.env.NODE_ENV !== 'production';
  }

  async search({ country, city, category, businessName, limit = 20 }) {
    const count = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const suffixes = pickSuffixes(category || '');
    const location = [city, country].filter(Boolean).join(', ') || 'Sample City, Sample Country';
    const results = [];

    for (let i = 0; i < count; i += 1) {
      const prefix = PREFIXES[i % PREFIXES.length];
      const suffix = suffixes[i % suffixes.length];
      const hasWebsite = i % 3 === 0;
      const baseName = businessName
        ? `${businessName}${count > 1 ? ` ${i + 1}` : ''}`
        : `${prefix} ${suffix}`;
      const websiteStatus = hasWebsite ? 'Has website' : 'No website';
      const record = {
        externalId: `demo-${i + 1}`,
        businessName: baseName,
        category: normaliseCategory(category || 'Business services'),
        phone: '',
        email: '',
        website: hasWebsite ? 'https://example.com' : '',
        address: `Sample address ${i + 1}, ${location}`,
        city: city || 'Sample City',
        country: country || 'Sample Country',
        websiteStatus,
        source: 'Demo dataset (sample data, not a real business)',
        sourceUrl: '',
        sourceProvider: 'demo',
        collectedAt: new Date(),
        isDemo: true,
      };
      const { score, reasons } = calculateOpportunityScore(record);
      results.push({ ...record, opportunityScore: score, scoreReasons: reasons });
    }

    return {
      results,
      provider: this.name,
      warnings: [
        'Showing clearly-labelled demo records. Connect GOOGLE_PLACES_API_KEY or a licensed directory provider for real business data.',
      ],
      attribution: '',
    };
  }
}

export default DemoDataProvider;
