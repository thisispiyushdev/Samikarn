import { cacheMiddleware, clearCache } from '../middleware/cacheMiddleware.js';
import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { listReports, getReport, createReport, updateReport, deleteReport } from '../controllers/reportController.js';

const router = express.Router();

router.get('/', cacheMiddleware(300), listReports);
router.get('/:id', getReport);
router.post('/', requireAuth, clearCache('/api/reports'), createReport);
router.put('/:id', requireAuth, clearCache('/api/reports'), updateReport);
router.delete('/:id', requireAuth, clearCache('/api/reports'), deleteReport);

export default router;
