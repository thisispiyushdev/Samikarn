import { cacheMiddleware, clearCache } from '../middleware/cacheMiddleware.js';
import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { listMedia, getMediaImage, createMedia, updateMedia, deleteMedia } from '../controllers/mediaController.js';

const router = express.Router();

router.get('/', cacheMiddleware(900), listMedia);
router.get('/:id/image', getMediaImage);
router.post('/', requireAuth, clearCache('/api/media'), createMedia);
router.put('/:id', requireAuth, clearCache('/api/media'), updateMedia);
router.delete('/:id', requireAuth, clearCache('/api/media'), deleteMedia);

export default router;
