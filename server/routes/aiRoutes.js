import express from 'express';
import { body } from 'express-validator';
import {
  aiStatus,
  scoreLead,
  generateOutreach,
  outreachHistory,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { MESSAGE_TYPES } from '../models/Outreach.js';

const router = express.Router();

router.use(protect);

router.get('/status', aiStatus);
router.post('/score/:leadId', scoreLead);
router.post(
  '/outreach/:leadId',
  [
    body('messageType').isIn(MESSAGE_TYPES).withMessage('Select a valid message type'),
    body('tone').optional().isString().trim().isLength({ max: 60 }),
  ],
  validate,
  generateOutreach
);
router.get('/outreach/:leadId', outreachHistory);

export default router;
