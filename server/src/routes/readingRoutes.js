import { Router } from 'express';
import {
  addReading,
  editReading,
  getSingleReading,
  listReadings,
  removeReading,
} from '../controllers/readingController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/', addReading);
router.get('/', listReadings);
router.get('/:id', getSingleReading);
router.put('/:id', editReading);
router.delete('/:id', removeReading);

export default router;
