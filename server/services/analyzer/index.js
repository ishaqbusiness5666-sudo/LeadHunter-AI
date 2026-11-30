import { safeFetchPage } from '../../utils/ssrf.js';
import { extractWebsiteEvidence, heuristicAudit } from './website.js';
import { fetchPageSpeed } from './pagespeed.js';
import { generateCompletion, isAIConfigured, parseJSONResponse } from '../ai/index.js';
import { buildAuditPrompt } from '../ai/promptTemplates.js';

const computeHeuristicScore = (evidence, pagespeed) => {
  let score = 100;
  if (!evidence.https) score -= 20;
  if (!evidence.hasViewport) score -= 12;
  if (evidence.responseTimeMs > 3000) score -= 10;
  if (evidence.pageSizeKb > 700) score -= 5;
  if (!evidence.metaDescription) score -= 8;
  if (evidence.h1Count === 0) score -= 6;
  if (evidence.imagesWithoutAlt > 0) score -= 5;
  if (!evidence.hasTelLink && !evidence.hasMailto && !evidence.hasContactForm) score -= 8;
  if (!evidence.hasMap) score -= 3;
  if (evidence.wordCount < 250) score -= 6;

  score = Math.max(5, Math.min(100, score));
  if (pagespeed?.performance != null) {
    score = Math.round(pagespeed.performance * 0.6 + score * 0.4);
  }
  return score;
};

export const analyzeWebsite = async (url) => {
  const started = Date.now();
  let fetched;
  try {
    fetched = await safeFetchPage(url, {
      timeout: Number(process.env.ANALYZER_TIMEOUT_MS) || 12000,
    });
  } catch (err) {
    if (err.name === 'UnsafeUrlError') throw err;
    const wrapped = new Error(
      'The website could not be reached for analysis. It may be offline, blocking automated requests or timing out.'
    );
    wrapped.statusCode = 502;
    throw wrapped;
  }

  const responseTimeMs = Date.now() - started;
  const evidence = extractWebsiteEvidence(fetched.html, fetched.url, responseTimeMs);
  const pagespeed = await fetchPageSpeed(fetched.url, 'mobile');

  const heuristic = heuristicAudit(evidence);
  let findings = heuristic.findings;
  let recommendations = heuristic.recommendations;
  let source = 'heuristic';

  if (isAIConfigured()) {
    try {
      const { content } = await generateCompletion({
        system: 'You are a precise website quality analyst. Return only valid JSON.',
        prompt: buildAuditPrompt({ ...evidence, pagespeed }),
        temperature: 0.2,
      });
      const parsed = parseJSONResponse(content);
      if (Array.isArray(parsed.findings) && parsed.findings.length) {
        findings = parsed.findings.slice(0, 6);
        recommendations = (parsed.recommendations || recommendations).slice(0, 6);
        source = 'ai';
      }
    } catch {
      source = 'heuristic';
    }
  }

  const overallScore = computeHeuristicScore(evidence, pagespeed);

  return {
    url: fetched.url,
    performance: pagespeed?.performance ?? null,
    accessibility: pagespeed?.accessibility ?? null,
    seo: pagespeed?.seo ?? null,
    bestPractices: pagespeed?.bestPractices ?? null,
    mobileFriendly: evidence.hasViewport,
    overallScore,
    metrics: {
      ...evidence,
      lighthouse: pagespeed?.metrics || null,
      pagespeedUsed: Boolean(pagespeed),
    },
    findings,
    recommendations,
    source,
  };
};

export default analyzeWebsite;
