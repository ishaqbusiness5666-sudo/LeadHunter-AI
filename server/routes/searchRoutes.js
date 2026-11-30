import express from 'express';
import { body } from 'express-validator';
import { search, searchHistory, getSearch } from '../controllers/searchController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('country').optional().isString().trim().isLength({ max: 120 }),
    body('city').optional().isString().trim().isLength({ max: 120 }),
    body('category').optional().isString().trim().isLength({ max: 160 }),
    body('businessName').optional().isString().trim().isLength({ max: 160 }),
    body('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  ],
  validate,
  search
);

router.get('/history', searchHistory);
router.get('/:id', getSearch);

export default router;
