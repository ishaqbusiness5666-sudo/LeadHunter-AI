import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken, setAuthCookie } from '../middleware/auth.js';
import {
  isConsoleEmailAllowed,
  isEmailConfigured,
  sendVerificationEmail,
} from '../services/email/index.js';

const VERIFICATION_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;
const RESEND_AFTER_SECONDS = Math.ceil(RESEND_COOLDOWN_MS / 1000);

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  company: user.company,
  services: user.services,
  emailVerified: user.emailVerified !== false,
});

const authPayload = (user, token) => ({ user: publicUser(user), token });

const hasVerifiedEmail = (user) => user.emailVerified !== false;

const debugCode = (code) => {
  const enabled =
    process.env.NODE_ENV === 'test' ||
    (process.env.NODE_ENV !== 'production' && process.env.EMAIL_DEBUG === 'true');
  return enabled ? { debugVerificationCode: code } : {};
};

const createVerification = async (user) => {
  const code = String(crypto.randomInt(100000, 1000000));
  user.emailVerificationCode = await bcrypt.hash(code, 10);
  user.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS);
  user.emailVerificationAttempts = 0;
  user.verificationSentAt = new Date();
  await user.save();
  return code;
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!isEmailConfigured() && !isConsoleEmailAllowed()) {
    res.status(503);
    throw new Error('Email verification is not configured on this server.');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error('An account with this email already exists.');
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hashed, emailVerified: false });
  const code = await createVerification(user);

  let delivery;
  try {
    delivery = await sendVerificationEmail({ to: user.email, name: user.name, code });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    res.status(error.statusCode || 502);
    throw new Error('Could not send the verification email. Check the server email settings and try again.');
  }

  res.status(201).json({
    message: 'Account created. Enter the 6-digit code sent to your email.',
    email: user.email,
    requiresEmailVerification: true,
    emailDelivery: delivery.delivered ? 'email' : 'console',
    resendAfter: RESEND_AFTER_SECONDS,
    ...debugCode(code),
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, code } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+emailVerificationCode +emailVerificationExpires +emailVerificationAttempts'
  );

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired verification code.');
  }

  if (hasVerifiedEmail(user)) {
    res.status(400);
    throw new Error('This email is already verified. Please sign in.');
  }

  if (
    !user.emailVerificationCode ||
    !user.emailVerificationExpires ||
    user.emailVerificationExpires.getTime() < Date.now()
  ) {
    return res.status(400).json({
      message: 'Verification code expired. Request a new code.',
      codeExpired: true,
    });
  }

  if ((user.emailVerificationAttempts || 0) >= MAX_VERIFICATION_ATTEMPTS) {
    return res.status(429).json({
      message: 'Too many incorrect attempts. Request a new code.',
      codeExpired: true,
    });
  }

  const matches = await bcrypt.compare(String(code), user.emailVerificationCode);
  if (!matches) {
    user.emailVerificationAttempts = (user.emailVerificationAttempts || 0) + 1;
    await user.save();
    const remaining = Math.max(MAX_VERIFICATION_ATTEMPTS - user.emailVerificationAttempts, 0);
    res.status(400);
    throw new Error(
      remaining > 0
        ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
        : 'Too many incorrect attempts. Request a new code.'
    );
  }

  user.emailVerified = true;
  user.emailVerificationCode = null;
  user.emailVerificationExpires = null;
  user.emailVerificationAttempts = 0;
  user.verificationSentAt = null;
  await user.save();

  const token = signToken(user._id);
  setAuthCookie(res, token);
  res.json(authPayload(user, token));
});

export const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const genericMessage = 'If that account needs verification, a new code has been sent.';

  if (!isEmailConfigured() && !isConsoleEmailAllowed()) {
    res.status(503);
    throw new Error('Email verification is not configured on this server.');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+verificationSentAt');

  if (!user || hasVerifiedEmail(user)) {
    return res.json({ message: genericMessage, resendAfter: RESEND_AFTER_SECONDS });
  }

  if (user.verificationSentAt) {
    const elapsed = Date.now() - user.verificationSentAt.getTime();
    if (elapsed < RESEND_COOLDOWN_MS) {
      const retryAfter = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
      return res.status(429).json({
        message: `Please wait ${retryAfter} seconds before requesting another code.`,
        retryAfter,
      });
    }
  }

  const code = await createVerification(user);

  let delivery;
  try {
    delivery = await sendVerificationEmail({ to: user.email, name: user.name, code });
  } catch (error) {
    res.status(error.statusCode || 502);
    throw new Error('Could not send the verification email. Check the server email settings and try again.');
  }

  res.json({
    message: genericMessage,
    emailDelivery: delivery.delivered ? 'email' : 'console',
    resendAfter: RESEND_AFTER_SECONDS,
    ...debugCode(code),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }
  if (!hasVerifiedEmail(user)) {
    return res.status(403).json({
      message: 'Please verify your email address before signing in.',
      requiresEmailVerification: true,
      email: user.email,
    });
  }
  const token = signToken(user._id);
  setAuthCookie(res, token);
  res.json(authPayload(user, token));
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, company, services } = req.body;
  const user = await User.findById(req.user._id);
  if (name) user.name = name;
  if (typeof company === 'string') user.company = company;
  if (Array.isArray(services)) user.services = services.slice(0, 20);
  await user.save();
  res.json({ user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    res.status(401);
    throw new Error('Current password is incorrect.');
  }
  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated successfully' });
});

export default {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  me,
  updateProfile,
  changePassword,
};
