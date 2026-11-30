const HIGH_VALUE_CATEGORIES = [
  'restaurant',
  'cafe',
  'dental',
  'clinic',
  'gym',
  'salon',
  'real estate',
  'hotel',
  'school',
  'construction',
  'car dealer',
  'travel',
];

export const priorityFor = (score) => {
  if (score == null) return 'Unscored';
  if (score >= 80) return 'High';
  if (score >= 50) return 'Medium';
  return 'Low';
};

export const calculateOpportunityScore = (lead = {}, audit = null) => {
  const reasons = [];
  let score = 30;

  if (lead.websiteStatus === 'No website') {
    score += 35;
    reasons.push('No website detected, which is the strongest website-service opportunity signal.');
  } else if (lead.websiteStatus === 'Has website') {
    if (audit) {
      const perf = audit.performance ?? audit.overallScore ?? 60;
      const mobile = audit.mobileFriendly;
      const gap = 100 - perf;
      score += Math.round(gap * 0.2);
      if (perf < 50) {
        reasons.push(`Website performance is low (${perf}/100) based on the latest audit.`);
      } else if (perf < 75) {
        reasons.push(`Website performance has room to improve (${perf}/100).`);
      }
      if (mobile === false) {
        score += 10;
        reasons.push('Website does not appear to be mobile-friendly.');
      }
      if (Array.isArray(audit.findings) && audit.findings.length) {
        score += Math.min(audit.findings.length * 2, 10);
        reasons.push(`${audit.findings.length} concrete improvement finding(s) recorded in the audit.`);
      }
    } else {
      reasons.push('Website exists but has not been audited yet, so the opportunity is unverified.');
    }
  } else {
    reasons.push('Website availability is unknown, so the opportunity cannot be verified.');
  }

  const haystack = `${lead.category || ''} ${lead.businessName || ''}`.toLowerCase();
  if (HIGH_VALUE_CATEGORIES.some((c) => haystack.includes(c))) {
    score += 8;
    reasons.push('Business category is commonly underserved by professional websites.');
  }

  const contactFields = ['phone', 'email', 'address'].filter((f) => lead[f]);
  if (contactFields.length) {
    score += contactFields.length * 3;
    reasons.push(`Has ${contactFields.length}/3 contact field(s) available for outreach.`);
  } else {
    reasons.push('No direct contact information is available, which limits outreach.');
  }

  if (lead.email) score += 3;
  if (lead.source && lead.sourceProvider) {
    reasons.push(`Data provenance recorded: ${lead.source} (${lead.sourceProvider}).`);
  }

  score = Math.max(0, Math.min(100, score));
  return { score, reasons };
};

export default { calculateOpportunityScore, priorityFor };
