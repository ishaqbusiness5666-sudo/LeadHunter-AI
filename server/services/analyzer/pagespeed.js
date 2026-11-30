import axios from 'axios';

export const fetchPageSpeed = async (url, strategy = 'mobile') => {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) return null;

  try {
    const { data } = await axios.get(
      'https://www.googleapis.com/pagespeedonline/v5/runPagespeed',
      {
        params: {
          url,
          key,
          strategy,
          category: ['performance', 'accessibility', 'seo', 'best-practices'],
        },
        timeout: 30000,
      }
    );
    const categories = data?.lighthouseResult?.categories || {};
    const score = (name) => {
      const raw = categories[name]?.score;
      return raw == null ? null : Math.round(raw * 100);
    };
    return {
      performance: score('performance'),
      accessibility: score('accessibility'),
      seo: score('seo'),
      bestPractices: score('best-practices'),
      strategy,
      metrics: data?.lighthouseResult?.audits?.metrics?.details?.items?.[0] || {},
    };
  } catch {
    return null;
  }
};

export default fetchPageSpeed;
