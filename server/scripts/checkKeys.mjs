import 'dotenv/config';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';

const results = [];

const add = (name, status, detail) => {
  results.push({ name, status, detail });
  console.log(`${name.padEnd(25)} ${status.padEnd(5)} ${detail}`);
};

const sanitize = (value, secrets = []) => {
  let text = String(value || '').replace(/\s+/g, ' ').trim();
  for (const secret of secrets) {
    if (secret) text = text.split(secret).join('[redacted]');
  }
  return text
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***@')
    .slice(0, 240);
};

const placeholder = (value) => !value || /<[^>]+>/.test(value);

const getJson = async (url, options, secret) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(25000) });
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  return { response, data, message: sanitize(data?.error?.message || data?.message || '', [secret]) };
};

const checkJwt = () => {
  const secret = process.env.JWT_SECRET || '';
  if (!secret) return add('JWT_SECRET', 'FAIL', 'missing');
  if (secret.length < 32) return add('JWT_SECRET', 'WARN', `only ${secret.length} characters; use 32+`);
  return add('JWT_SECRET', 'OK', `${secret.length} characters`);
};

const checkMongo = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) return add('MONGO_URI', 'SKIP', 'empty; development uses in-memory DB');
  if (placeholder(uri)) {
    return add('MONGO_URI', 'WARN', 'placeholder <...> still present; Atlas is not being used');
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, maxPoolSize: 3 });
    await mongoose.connection.db.admin().command({ ping: 1 });
    add('MONGO_URI', 'OK', `connected to database "${mongoose.connection.name}"`);
  } catch (error) {
    add('MONGO_URI', 'FAIL', sanitize(error.message, [uri]));
  } finally {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  }
};

const checkGooglePlaces = async () => {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return add('GOOGLE_PLACES_API_KEY', 'SKIP', 'not set');
  try {
    const { response, data, message } = await getJson(
      'https://places.googleapis.com/v1/places:searchText',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'places.id,places.displayName',
        },
        body: JSON.stringify({ textQuery: 'coffee shop in Karachi', pageSize: 1 }),
      },
      key
    );
    if (!response.ok) {
      return add('GOOGLE_PLACES_API_KEY', 'FAIL', `HTTP ${response.status}: ${message || 'request failed'}`);
    }
    const count = Array.isArray(data.places) ? data.places.length : 0;
    add('GOOGLE_PLACES_API_KEY', 'OK', `Places API responded (${count} result)`);
  } catch (error) {
    add('GOOGLE_PLACES_API_KEY', 'FAIL', sanitize(error.message, [key]));
  }
};

const checkOpenAI = async () => {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return add('OPENAI_API_KEY', 'SKIP', 'not set (OpenRouter is used if configured)');
  try {
    const { response, data, message } = await getJson(
      'https://api.openai.com/v1/models',
      { headers: { Authorization: `Bearer ${key}` } },
      key
    );
    if (!response.ok) {
      return add('OPENAI_API_KEY', 'FAIL', `HTTP ${response.status}: ${message || 'request failed'}`);
    }
    add('OPENAI_API_KEY', 'OK', `${data.data?.length || 0} models available`);
  } catch (error) {
    add('OPENAI_API_KEY', 'FAIL', sanitize(error.message, [key]));
  }
};

const checkOpenRouter = async () => {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return add('OPENROUTER_API_KEY', 'SKIP', 'not set');
  try {
    const { response, data, message } = await getJson(
      'https://openrouter.ai/api/v1/key',
      { headers: { Authorization: `Bearer ${key}` } },
      key
    );
    if (!response.ok) {
      return add('OPENROUTER_API_KEY', 'FAIL', `HTTP ${response.status}: ${message || 'request failed'}`);
    }
    const info = data.data || {};
    const parts = ['valid'];
    if (info.is_free_tier === true) parts.push('free tier');
    if (typeof info.usage === 'number') parts.push(`usage $${info.usage}`);
    if (typeof info.limit === 'number') parts.push(`limit $${info.limit}`);
    add('OPENROUTER_API_KEY', 'OK', parts.join('; '));
  } catch (error) {
    add('OPENROUTER_API_KEY', 'FAIL', sanitize(error.message, [key]));
  }
};

const checkBrevo = async () => {
  const key = process.env.BREVO_API_KEY;
  if (!key) return add('BREVO_API_KEY', 'SKIP', 'not set');
  try {
    const response = await fetch('https://api.brevo.com/v3/account', {
      headers: { 'api-key': key, accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    if (!response.ok) {
      const message = sanitize(data?.message || data?.error || '', [key]);
      if (response.status === 401 && /unrecognised IP|unauthorized IP|authorised IP/i.test(message)) {
        return add(
          'BREVO_API_KEY',
          'WARN',
          'API blocked by Brevo IP allowlist; add this IP or keep the SMTP fallback configured'
        );
      }
      return add('BREVO_API_KEY', 'FAIL', `HTTP ${response.status}: ${message || 'request failed'}`);
    }
    const plan = Array.isArray(data.plan) ? data.plan[0]?.type : data.plan?.type;
    add('BREVO_API_KEY', 'OK', plan ? `account reachable; plan ${plan}` : 'account reachable');
  } catch (error) {
    add('BREVO_API_KEY', 'FAIL', sanitize(error.message, [key]));
  }
};

const checkSender = () => {
  const from = process.env.EMAIL_FROM || '';
  if (!from) return add('EMAIL_FROM', 'WARN', 'not set; add a Brevo-verified sender');
  if (/example\.com|your-|localhost/i.test(from)) {
    return add('EMAIL_FROM', 'WARN', 'placeholder sender; use an address verified in Brevo');
  }
  return add('EMAIL_FROM', 'OK', 'sender configured');
};

const checkPageSpeed = async () => {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) return add('PAGESPEED_API_KEY', 'SKIP', 'not set; audits skip Lighthouse metrics');
  try {
    const url = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent('https://example.com')}&strategy=desktop&key=${encodeURIComponent(key)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    if (!response.ok) {
      const message = sanitize(data?.error?.message || '', [key]);
      return add('PAGESPEED_API_KEY', 'FAIL', `HTTP ${response.status}: ${message || 'request failed'}`);
    }
    const score = data?.lighthouseResult?.categories?.performance?.score;
    add(
      'PAGESPEED_API_KEY',
      'OK',
      typeof score === 'number' ? `PageSpeed responded (performance ${Math.round(score * 100)})` : 'PageSpeed responded'
    );
  } catch (error) {
    add('PAGESPEED_API_KEY', 'FAIL', sanitize(error.message, [key]));
  }
};

const checkSmtp = async () => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    return add(
      'SMTP',
      'SKIP',
      process.env.BREVO_API_KEY
        ? 'not configured; Brevo API will be used'
        : 'not configured; dev prints the code in the server console'
    );
  }
  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user, pass },
  });
  try {
    await transporter.verify();
    add('SMTP', 'OK', `${host}:${port} login verified`);
  } catch (error) {
    add('SMTP', 'FAIL', sanitize(error.message, [pass]));
  }
};

const main = async () => {
  console.log('\nLeadHunter AI - API key check\n');
  checkJwt();
  await checkMongo();
  await checkGooglePlaces();
  await checkOpenAI();
  await checkOpenRouter();
  await checkBrevo();
  checkSender();
  await checkPageSpeed();
  await checkSmtp();

  const failed = results.filter((item) => item.status === 'FAIL').length;
  const ok = results.filter((item) => item.status === 'OK').length;
  const warnings = results.filter((item) => item.status === 'WARN').length;
  const skipped = results.filter((item) => item.status === 'SKIP').length;

  console.log(`\nSummary: ${ok} OK, ${failed} failed, ${warnings} warning, ${skipped} skipped`);
  if (failed) process.exitCode = 1;
};

main().catch((error) => {
  console.error('\nKey check crashed:', sanitize(error.message));
  process.exitCode = 1;
});
