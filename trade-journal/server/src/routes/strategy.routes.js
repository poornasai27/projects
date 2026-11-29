import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listStrategies, createStrategy, deleteStrategy,
} from '../controllers/strategy.controller.js';

const router = Router();

router.use(requireAuth);

router.route('/').get(listStrategies).post(createStrategy);
router.delete('/:id', deleteStrategy);

export default router;
