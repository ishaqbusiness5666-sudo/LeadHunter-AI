import express from 'express';
import { body } from 'express-validator';
import {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  me,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Full name is required'),
    body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('confirmPassword')
      .custom((value, { req }) => value === req.body.password)
      .withMessage('Passwords do not match'),
  ],
  validate,
  register
);

router.post(
  '/verify-email',
  [
    body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
    body('code')
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('Enter the 6-digit verification code'),
  ],
  validate,
  verifyEmail
);

router.post(
  '/resend-verification',
  [body('email').isEmail().withMessage('Enter a valid email').normalizeEmail()],
  validate,
  resendVerification
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post('/logout', logout);
router.get('/me', protect, me);
router.patch('/profile', protect, updateProfile);
router.patch(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  changePassword
);

export default router;
