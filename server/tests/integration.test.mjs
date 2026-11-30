import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-secret';
process.env.ALLOW_DEMO_DATA = 'true';
// Force the deterministic demo/heuristic paths so the suite never calls paid
// external providers, even if real keys exist in server/.env.
process.env.GOOGLE_PLACES_API_KEY = '';
process.env.PAGESPEED_API_KEY = '';
process.env.OPENAI_API_KEY = '';
process.env.OPENROUTER_API_KEY = '';
process.env.BREVO_API_KEY = '';
process.env.SMTP_HOST = '';
process.env.SMTP_USER = '';
process.env.SMTP_PASS = '';

let mongod;
let server;

const main = async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri('leadhunter_test');

  const { connectDB } = await import('../config/db.js');
  await connectDB();
  const { default: app } = await import('../server.js');
  server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;

  let token = '';

  const call = async (path, { method = 'GET', body, auth = true } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
    return { status: res.status, data, headers: res.headers };
  };

  let r = await call('/health', { auth: false });
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'ok');
  console.log('health ok');

  r = await call('/leads', { auth: false });
  assert.equal(r.status, 401);
  console.log('auth protection ok');

  const email = 'test@example.com';
  const password = 'password123';

  r = await call('/auth/register', {
    method: 'POST',
    auth: false,
    body: { name: 'Test User', email, password, confirmPassword: password },
  });
  assert.equal(r.status, 201);
  assert.equal(r.data.requiresEmailVerification, true);
  assert.equal(r.data.token, undefined);
  assert.equal(r.data.email, email);
  assert.match(String(r.data.debugVerificationCode), /^\d{6}$/);
  const verificationCode = r.data.debugVerificationCode;
  console.log('register created unverified account + code ok');

  r = await call('/auth/register', {
    method: 'POST',
    auth: false,
    body: { name: 'Test User', email, password, confirmPassword: password },
  });
  assert.equal(r.status, 409);
  console.log('duplicate registration blocked ok');

  r = await call('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  assert.equal(r.status, 403);
  assert.equal(r.data.requiresEmailVerification, true);
  console.log('unverified login blocked ok');

  r = await call('/auth/resend-verification', {
    method: 'POST',
    auth: false,
    body: { email },
  });
  assert.equal(r.status, 429);
  assert.ok(r.data.retryAfter >= 1);
  console.log('resend cooldown ok');

  const wrongCode = verificationCode === '000000' ? '000001' : '000000';
  r = await call('/auth/verify-email', {
    method: 'POST',
    auth: false,
    body: { email, code: wrongCode },
  });
  assert.equal(r.status, 400);
  console.log('incorrect verification code rejected ok');

  r = await call('/auth/verify-email', {
    method: 'POST',
    auth: false,
    body: { email, code: verificationCode },
  });
  assert.equal(r.status, 200);
  token = r.data.token;
  assert.ok(token);
  assert.equal(r.data.user.emailVerified, true);
  console.log('email verification + token ok');

  r = await call('/auth/me');
  assert.equal(r.status, 200);
  assert.equal(r.data.user.email, email);
  assert.equal(r.data.user.emailVerified, true);
  console.log('me ok');

  r = await call('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  assert.equal(r.status, 200);
  token = r.data.token;
  console.log('login ok');

  r = await call('/auth/resend-verification', {
    method: 'POST',
    auth: false,
    body: { email },
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.debugVerificationCode, undefined);
  console.log('resend after verification is generic ok');

  r = await call('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password: 'wrong-password' },
  });
  assert.equal(r.status, 401);
  console.log('bad login rejected ok');

  r = await call('/search', {
    method: 'POST',
    body: { country: 'Pakistan', city: 'Karachi', category: 'Restaurants', websiteStatus: 'Any', limit: 20 },
  });
  assert.equal(r.status, 200);
  assert.ok(r.data.results.length > 0);
  assert.equal(r.data.provider, 'demo');
  const discovered = r.data.results;
  console.log('discovery search ok:', discovered.length, 'results');

  const first = discovered[0];
  r = await call('/leads', { method: 'POST', body: first });
  assert.equal(r.status, 201);
  const leadId = r.data.lead._id;
  console.log('save lead ok');

  r = await call('/leads', { method: 'POST', body: first });
  assert.equal(r.data.duplicate, true);
  console.log('duplicate lead prevented ok');

  r = await call('/leads', { method: 'POST', body: { businessName: 'Manual Bakery', category: 'Bakery', city: 'Lahore', country: 'Pakistan', websiteStatus: 'No website', phone: '03000000000' } });
  assert.equal(r.status, 201);
  const manualId = r.data.lead._id;
  assert.ok(r.data.lead.opportunityScore >= 0);
  console.log('manual lead + heuristic score ok:', r.data.lead.opportunityScore);

  r = await call('/leads/bulk', { method: 'POST', body: { leads: discovered.slice(1, 4) } });
  assert.equal(r.status, 201);
  assert.ok(r.data.savedCount >= 1);
  console.log('bulk save ok:', r.data.savedCount, 'saved,', r.data.skipped, 'skipped');

  r = await call('/leads?limit=10');
  assert.equal(r.status, 200);
  assert.ok(r.data.leads.length >= 2);
  assert.ok(r.data.pagination.total >= 2);
  console.log('lead list ok:', r.data.pagination.total);

  r = await call(`/leads/${manualId}`, { method: 'PATCH', body: { leadStatus: 'Contacted', notes: 'Called owner' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.lead.leadStatus, 'Contacted');
  console.log('lead update ok');

  r = await call(`/ai/score/${manualId}`, { method: 'POST', body: {} });
  assert.equal(r.status, 200);
  assert.ok(r.data.score >= 0 && r.data.score <= 100);
  assert.ok(r.data.reasons.length > 0);
  console.log('explainable scoring ok:', r.data.score, r.data.priority);

  r = await call(`/leads/${manualId}`);
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.audits));
  assert.ok(Array.isArray(r.data.outreach));
  console.log('lead detail ok');

  r = await call('/dashboard/stats');
  assert.equal(r.status, 200);
  assert.ok(r.data.stats.totalLeads >= 2);
  assert.ok(r.data.charts.leadsOverTime.length === 30);
  console.log('dashboard stats ok:', r.data.stats.totalLeads, 'leads');

  r = await call('/search/history');
  assert.equal(r.status, 200);
  assert.ok(r.data.searches.length >= 1);
  console.log('search history ok');

  r = await call('/export/csv');
  assert.equal(r.status, 200);
  assert.match(String(r.headers.get('content-type')), /text\/csv/);
  assert.match(r.data, /Business Name/);
  console.log('CSV export ok');

  r = await call('/export/json');
  assert.equal(r.status, 200);
  const parsed = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  assert.ok(parsed.count >= 2);
  console.log('JSON export ok:', parsed.count);

  r = await call('/export/excel');
  assert.equal(r.status, 200);
  assert.match(String(r.headers.get('content-type')), /spreadsheet/);
  console.log('Excel export ok');

  const withWebsite = discovered.find((d) => d.website);
  if (withWebsite) {
    r = await call('/leads', { method: 'POST', body: withWebsite });
    const webLeadId = r.data.lead._id;
    r = await call(`/analyzer/${webLeadId}`, { method: 'POST' });
    assert.equal(r.status, 201);
    assert.ok(r.data.audit.findings.length > 0);
    assert.ok(r.data.audit.overallScore >= 0);
    console.log('website audit ok:', r.data.audit.overallScore, '/100,', r.data.audit.findings.length, 'findings');
  } else {
    console.log('website audit skipped: no demo record with website');
  }

  r = await call('/leads', { method: 'POST', body: { businessName: 'SSRF Test', website: 'http://127.0.0.1:5000/admin', websiteStatus: 'Has website' } });
  const ssrfId = r.data.lead._id;
  r = await call(`/analyzer/${ssrfId}`, { method: 'POST' });
  assert.equal(r.status, 400);
  console.log('SSRF protection ok');

  r = await call(`/ai/outreach/${manualId}`, { method: 'POST', body: { messageType: 'Professional email', tone: 'Friendly' } });
  assert.equal(r.status, 503);
  console.log('AI outreach correctly reports missing provider ok');

  r = await call('/leads', { method: 'POST', body: { businessName: 'Google Record Co', website: 'https://example.org', websiteStatus: 'Has website', sourceProvider: 'google_places', source: 'Google Places API' } });
  assert.equal(r.status, 201);
  console.log('google-sourced lead created ok');

  r = await call('/export/csv');
  assert.equal(r.status, 200);
  assert.ok(Number(r.headers.get('x-excluded-count')) >= 1);
  assert.ok(!String(r.data).includes('Google Record Co'));
  console.log('google records excluded from export by default ok');

  r = await call('/export/csv?includeGoogle=true');
  assert.equal(r.status, 200);
  assert.ok(String(r.data).includes('Google Record Co'));
  console.log('google records included only when allowed ok');

  r = await call('/auth/logout', { method: 'POST' });
  assert.equal(r.status, 200);
  console.log('logout ok');

  console.log('\nALL INTEGRATION CHECKS PASSED');
};

main()
  .catch((err) => {
    console.error('\nINTEGRATION TEST FAILED');
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await Promise.allSettled([
      (await import('mongoose')).default.disconnect(),
      mongod?.stop(),
    ]);
    process.exit(process.exitCode || 0);
  });
