const stripTags = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');

const firstMatch = (html, regex) => {
  const match = html.match(regex);
  return match ? match[1] : null;
};

export const extractWebsiteEvidence = (html, finalUrl, responseTimeMs) => {
  const text = stripTags(html);
  const title = firstMatch(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescription =
    firstMatch(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    firstMatch(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const lang = firstMatch(html, /<html[^>]+lang=["']([^"']+)["']/i);
  const canonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  const structuredData = /application\/ld\+json/i.test(html);
  const hasForm = /<form[\s>]/i.test(html);
  const hasTelLink = /href=["']tel:/i.test(html);
  const hasMailto = /href=["']mailto:/i.test(html);
  const hasMap = /maps\.(google|apple)\.com|google\.[a-z.]+\/maps/i.test(html);
  const socialLinks = /(facebook|instagram|linkedin|twitter|x\.com|tiktok)\.com/i.test(html);

  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  const images = html.match(/<img\b[^>]*>/gi) || [];
  const imagesWithoutAlt = images.filter((img) => !/\balt\s*=\s*["'][^"']+["']/i.test(img)).length;

  const wordCount = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean).length;

  const url = new URL(finalUrl);
  const pageSizeKb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);

  return {
    url: finalUrl,
    title: title ? title.trim() : '',
    metaDescription: metaDescription ? metaDescription.trim() : '',
    hasViewport: viewport,
    hasLang: Boolean(lang),
    hasCanonical: canonical,
    hasStructuredData: structuredData,
    hasContactForm: hasForm,
    hasTelLink,
    hasMailto,
    hasMap,
    hasSocialLinks: socialLinks,
    h1Count,
    imageCount: images.length,
    imagesWithoutAlt,
    wordCount,
    pageSizeKb,
    responseTimeMs,
    https: url.protocol === 'https:',
    domain: url.hostname,
  };
};

export const heuristicAudit = (evidence) => {
  const findings = [];
  const recommendations = [];

  if (!evidence.https) {
    findings.push('The website is served over plain HTTP, which browsers flag as not secure.');
    recommendations.push('Install an SSL certificate and redirect all traffic to HTTPS.');
  }
  if (!evidence.hasViewport) {
    findings.push('No responsive viewport meta tag was found, so mobile layout is unverified.');
    recommendations.push('Add a responsive layout with a correct viewport meta tag.');
  }
  if (evidence.responseTimeMs > 3000) {
    findings.push(`The page took about ${(evidence.responseTimeMs / 1000).toFixed(1)}s to respond.`);
    recommendations.push('Reduce server response time and compress assets to improve load speed.');
  }
  if (evidence.pageSizeKb > 700) {
    findings.push(`The HTML document is large (${evidence.pageSizeKb} KB) before assets are counted.`);
    recommendations.push('Trim inline markup and defer non-critical scripts to reduce page weight.');
  }
  if (!evidence.metaDescription) {
    findings.push('The page is missing a meta description.');
    recommendations.push('Write a concise meta description for each key page.');
  }
  if (evidence.h1Count === 0) {
    findings.push('No H1 heading was found on the page.');
    recommendations.push('Add a clear H1 heading that describes the main offering.');
  } else if (evidence.h1Count > 1) {
    findings.push(`The page has ${evidence.h1Count} H1 headings, which weakens structure.`);
    recommendations.push('Use a single H1 and organise content with H2/H3 headings.');
  }
  if (evidence.imagesWithoutAlt > 0) {
    findings.push(`${evidence.imagesWithoutAlt} image(s) are missing descriptive alt text.`);
    recommendations.push('Add alt text to meaningful images for accessibility and SEO.');
  }
  if (!evidence.hasTelLink && !evidence.hasMailto && !evidence.hasContactForm) {
    findings.push('No obvious phone link, email link or contact form was detected.');
    recommendations.push('Make phone, email and a contact form prominent on every page.');
  }
  if (!evidence.hasMap) {
    findings.push('No embedded map or location link was detected on the page.');
    recommendations.push('Add a Google Maps link or embedded map for the business location.');
  }
  if (evidence.wordCount < 250) {
    findings.push('The page has very little readable content, which limits search visibility.');
    recommendations.push('Add helpful service and location content for visitors and search engines.');
  }
  if (!evidence.hasSocialLinks) {
    findings.push('No social media links were detected on the page.');
    recommendations.push('Link to active social profiles to build trust.');
  }

  if (!findings.length) {
    findings.push('No major structural issues were detected in the page source.');
    recommendations.push('Review content freshness and conversion paths with the business owner.');
  }

  return { findings: findings.slice(0, 6), recommendations: recommendations.slice(0, 6) };
};

export default { extractWebsiteEvidence, heuristicAudit };
