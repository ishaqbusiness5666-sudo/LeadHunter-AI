import express from 'express';
import { exportCSV, exportExcel, exportJSON } from '../controllers/exportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/csv', exportCSV);
router.get('/excel', exportExcel);
router.get('/json', exportJSON);

export default router;
