import express from 'express';
import { body } from 'express-validator';
import {
  listLeads,
  getLead,
  createLead,
  bulkCreateLeads,
  updateLead,
  deleteLead,
  bulkDeleteLeads,
} from '../controllers/leadController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/', listLeads);
router.get('/:id', getLead);
router.post(
  '/',
  [body('businessName').trim().notEmpty().withMessage('Business name is required')],
  validate,
  createLead
);
router.post('/bulk', bulkCreateLeads);
router.patch('/bulk-delete', bulkDeleteLeads);
router.patch('/:id', updateLead);
router.delete('/:id', deleteLead);

export default router;
