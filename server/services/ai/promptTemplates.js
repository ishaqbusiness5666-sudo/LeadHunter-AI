const TONE_GUIDE = {
  Friendly: 'Warm, approachable and conversational, but still business-appropriate.',
  Professional: 'Clear, credible and concise, like an experienced consultant.',
  'Short and direct': 'Very brief, no fluff, get to the point in a few sentences.',
  'Persuasive but natural': 'Convincing without hype or pressure; grounded in real observations.',
};

export const buildOutreachPrompt = ({ lead, audit, messageType, tone, services, userName }) => {
  const evidence = {
    businessName: lead.businessName,
    category: lead.category,
    website: lead.website,
    websiteStatus: lead.websiteStatus,
    city: lead.city,
    country: lead.country,
    auditFindings: audit?.findings || [],
    auditRecommendations: audit?.recommendations || [],
    performance: audit?.performance ?? null,
    mobileFriendly: audit?.mobileFriendly ?? null,
  };

  return `You are writing a business outreach message on behalf of ${userName || 'a web developer'} who offers: ${(services || []).join(', ') || 'web design and development'}.

Verified lead data:
${JSON.stringify(evidence, null, 2)}

Message type: ${messageType}
Tone: ${tone}. ${TONE_GUIDE[tone] || ''}

Rules:
- Sound like a thoughtful human, not a marketer. No emojis.
- Reference only verified facts from the data above. Never invent address, phone, revenue, demand or intent.
- If there is no website, frame it as an opportunity to discuss, not an assumption that they want one.
- Reference real audit findings when they exist; do not claim issues that are not in the findings.
- Keep email under 160 words, WhatsApp under 80 words, proposal under 220 words.
- Include one clear, low-pressure call to action.
- Return only the message text. ${
    messageType === 'Professional email' || messageType === 'Website redesign proposal'
      ? 'Start with a "Subject:" line.'
      : 'Do not include a subject line.'
  }`;
};

export const buildAuditPrompt = (evidence) =>
  `You are a website quality analyst. Based ONLY on this evidence collected from a public website, produce a JSON object:
{"findings": ["..."], "recommendations": ["..."]}

Evidence:
${JSON.stringify(evidence, null, 2)}

Rules:
- 3 to 6 findings and 3 to 6 recommendations.
- Each item is one concise, concrete sentence.
- Do not invent issues that are not supported by the evidence.
- Recommendations should be practical for a small business owner.
- Return valid JSON only, no markdown.`;

export default { buildOutreachPrompt, buildAuditPrompt };
