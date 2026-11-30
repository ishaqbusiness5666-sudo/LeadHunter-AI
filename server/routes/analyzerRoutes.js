import express from 'express';
import { analyzeLead, getAudit } from '../controllers/analyzerController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/:leadId', analyzeLead);
router.get('/:leadId', getAudit);

export default router;
