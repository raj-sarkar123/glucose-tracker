import { Router } from 'express';
import { dailyReport, monthlyReport, monthToDateReport } from '../controllers/reportController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/daily', dailyReport);
router.get('/month-to-date', monthToDateReport);
router.get('/monthly', monthlyReport);

export default router;
