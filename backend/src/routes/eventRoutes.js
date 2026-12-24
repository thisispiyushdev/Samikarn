import express from 'express';
import { clearCache } from '../middleware/cacheMiddleware.js';
import { requireAuth, verifyAdmin } from '../middleware/authMiddleware.js';
import {
  getFeaturedEvent,
  listEvents,
  getEventBySlug,
  getEventSchema,
  createEvent,
  updateFeaturedEvent,
  updateEventVisibility,
  deleteEvent,
  submitRegistration,
  listRegistrations,
  deleteRegistration,
} from '../controllers/eventController.js';

const router = express.Router();

// Static routes before :slug (no stale HTTP cache so visibility toggles apply on the spot)
router.get('/schema', getEventSchema);
router.get('/list', listEvents);
router.get('/by-slug/:slug', getEventBySlug);
router.post('/registrations', submitRegistration);
router.get('/registrations', requireAuth, verifyAdmin, listRegistrations);
router.delete('/registrations/:id', requireAuth, verifyAdmin, deleteRegistration);

router.get('/', getFeaturedEvent);
router.post('/', requireAuth, verifyAdmin, clearCache('/api/event'), createEvent);
router.put('/', requireAuth, verifyAdmin, clearCache('/api/event'), updateFeaturedEvent);
router.patch('/:slug/visibility', requireAuth, verifyAdmin, clearCache('/api/event'), updateEventVisibility);
router.put('/:slug', requireAuth, verifyAdmin, clearCache('/api/event'), updateFeaturedEvent);
router.delete('/:slug', requireAuth, verifyAdmin, clearCache('/api/event'), deleteEvent);

export default router;
