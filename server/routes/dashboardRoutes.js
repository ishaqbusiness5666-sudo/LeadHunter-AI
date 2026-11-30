import express from 'express';
import {
  getStats,
  recentLeads,
  recentSearches,
  activity,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/stats', getStats);
router.get('/recent-leads', recentLeads);
router.get('/searches', recentSearches);
router.get('/activity', activity);

export default router;
