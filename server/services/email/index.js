import nodemailer from 'nodemailer';

let cachedTransporter;

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const BREVO_ACCOUNT_ENDPOINT = 'https://api.brevo.com/v3/account';

const brevoApiKey = () => process.env.BREVO_API_KEY || '';

const parseSender = () => {
  const raw = (
    process.env.EMAIL_FROM ||
    process.env.EMAIL_FROM_ADDRESS ||
    process.env.SMTP_USER ||
    ''
  ).trim();
  const fallbackName = process.env.EMAIL_FROM_NAME || 'LeadHunter AI';
  if (!raw) return { name: fallbackName, email: '' };

  const angle = raw.match(/^(?:"?([^"<]*?)"?\s*)?<([^>]+)>$/);
  if (angle) {
    return {
      name: (angle[1] || fallbackName).trim(),
      email: angle[2].trim(),
    };
  }
  return { name: fallbackName, email: raw };
};

const formatAddress = ({ name, email }) =>
  name ? `"${name.replace(/"/g, '')}" <${email}>` : email;

const placeholderSender = (email) =>
  !email || /example\.com|your-|changeme|placeholder|localhost/i.test(email);

const brevoConfigured = () => Boolean(brevoApiKey() && !placeholderSender(parseSender().email));

const smtpConfigured = () =>
  Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      !placeholderSender(parseSender().email)
  );

const consoleFallbackAllowed = () =>
  !process.env.NODE_ENV ||
  process.env.NODE_ENV === 'development' ||
  process.env.NODE_ENV === 'test';

const getTransporter = () => {
  if (!smtpConfigured()) return null;
  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

const escapeHtml = (value) =>
  String(value || '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])
  );

const buildMessage = ({ name, code }) => {
  const subject = `${code} is your LeadHunter AI verification code`;
  const text = [
    `Hi ${name || 'there'},`,
    '',
    `Your LeadHunter AI verification code is ${code}.`,
    'It expires in 10 minutes.',
    '',
    "If you didn't create this account, you can ignore this email.",
  ].join('\n');
  const safeName = escapeHtml(name || 'there');
  const html = `
    <div style="max-width:520px;margin:0 auto;padding:32px;background:#0B0F19;border:1px solid #1F2937;border-radius:12px;font-family:Arial,Helvetica,sans-serif;color:#E5E7EB">
      <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#38BDF8">LeadHunter AI</p>
      <h1 style="margin:0 0 18px;font-size:22px;color:#FFFFFF">Verify your email</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6">Hi ${safeName}, use this code to finish creating your account:</p>
      <div style="margin:0 0 20px;padding:18px 24px;border-radius:10px;background:#111827;border:1px solid #1F2937;text-align:center;font-size:32px;font-weight:700;letter-spacing:10px;color:#38BDF8">${code}</div>
      <p style="margin:0 0 8px;font-size:14px;line-height:1.6">This code expires in 10 minutes.</p>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#9CA3AF">If you didn't create this account, you can safely ignore this email.</p>
    </div>
  `;
  return { subject, text, html };
};

const sendViaBrevo = async ({ to, name, subject, text, html }) => {
  const sender = parseSender();
  const response = await fetch(BREVO_ENDPOINT, {
    method: 'POST',
    headers: {
      'api-key': brevoApiKey(),
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: to, name: name || to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    let detail = '';
    try {
      const data = await response.json();
      detail = data?.message || data?.error || '';
    } catch {
      detail = '';
    }
    if (process.env.NODE_ENV !== 'test') {
      console.error(`Brevo email failed (HTTP ${response.status}): ${detail || 'unknown error'}`);
    }
    const error = new Error('Could not send the verification email. Please try again.');
    error.statusCode = 502;
    throw error;
  }

  return { delivered: true, channel: 'brevo' };
};

export const isEmailConfigured = () => brevoConfigured() || smtpConfigured();
export const isConsoleEmailAllowed = () => consoleFallbackAllowed();

export const sendVerificationEmail = async ({ to, name, code }) => {
  const message = buildMessage({ name, code });
  let brevoError;

  if (brevoConfigured()) {
    try {
      return await sendViaBrevo({ to, name, ...message });
    } catch (error) {
      brevoError = error;
      if (!smtpConfigured()) throw error;
      if (process.env.NODE_ENV !== 'test') {
        console.warn('Brevo API failed; retrying verification email through SMTP relay.');
      }
    }
  }

  const transporter = getTransporter();

  if (transporter) {
    try {
      await transporter.sendMail({
        from: formatAddress(parseSender()),
        to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      return { delivered: true, channel: 'smtp' };
    } catch (smtpError) {
      if (process.env.NODE_ENV !== 'test') {
        console.error(`SMTP email failed: ${smtpError.message}`);
      }
      if (brevoError) throw brevoError;
      const error = new Error('Could not send the verification email. Please try again.');
      error.statusCode = 502;
      throw error;
    }
  }

  if (brevoError) throw brevoError;

  if (!consoleFallbackAllowed()) {
    const error = new Error(
      'Email delivery is not configured. Set BREVO_API_KEY or SMTP_HOST, SMTP_USER and SMTP_PASS in server/.env.'
    );
    error.statusCode = 503;
    throw error;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.log(`\n[LeadHunter AI] Email verification code for ${to}: ${code}\n`);
  }
  return { delivered: false, channel: 'console' };
};

export const verifyEmailTransport = async () => {
  if (brevoConfigured()) {
    const response = await fetch(BREVO_ACCOUNT_ENDPOINT, {
      headers: { 'api-key': brevoApiKey(), accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      throw new Error(`Brevo account check failed with HTTP ${response.status}`);
    }
    return { configured: true, channel: 'brevo' };
  }

  const transporter = getTransporter();
  if (!transporter) return { configured: false };
  await transporter.verify();
  return { configured: true, channel: 'smtp' };
};

export default {
  isEmailConfigured,
  isConsoleEmailAllowed,
  sendVerificationEmail,
  verifyEmailTransport,
};
