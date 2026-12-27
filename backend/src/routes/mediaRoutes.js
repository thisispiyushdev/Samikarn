import { clearCache } from '../middleware/cacheMiddleware.js';
import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { listMedia, getMediaImage, createMedia, updateMedia, deleteMedia } from '../controllers/mediaController.js';

const router = express.Router();

// Serve fresh DB list on GET /api/media (images at /:id/image stay 1-year immutable cached)
router.get('/', listMedia);
router.get('/:id/image', getMediaImage);
router.post('/', requireAuth, clearCache('/api/media'), createMedia);
router.put('/:id', requireAuth, clearCache('/api/media'), updateMedia);
router.delete('/:id', requireAuth, clearCache('/api/media'), deleteMedia);

export default router;
