import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createTrade, listTrades, getTrade, updateTrade, deleteTrade, duplicateTrade,
} from '../controllers/trade.controller.js';

const router = Router();

router.use(requireAuth); // every trade route requires login

router.route('/').get(listTrades).post(createTrade);
router.post('/:id/duplicate', duplicateTrade);
router.route('/:id').get(getTrade).put(updateTrade).delete(deleteTrade);

export default router;
