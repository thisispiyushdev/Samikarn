import { clearCache } from '../middleware/cacheMiddleware.js';
import express from 'express';
import {
  listTestimonials,
  getTestimonialAvatar,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
} from '../controllers/testimonialController.js';
import { requireAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Serve fresh DB list on GET /api/testimonials (avatars at /:id/avatar stay 1-year immutable cached)
router.get('/', listTestimonials);
router.get('/:id/avatar', getTestimonialAvatar);
router.post('/', requireAuth, verifyAdmin, clearCache('/api/testimonials'), createTestimonial);
router.put('/:id', requireAuth, verifyAdmin, clearCache('/api/testimonials'), updateTestimonial);
router.delete('/:id', requireAuth, verifyAdmin, clearCache('/api/testimonials'), deleteTestimonial);

export default router;
