import express from 'express';
import { submitContactForm, getContacts, deleteContact, bulkDeleteContacts, addTestContact, testSubmitFromBrowser } from '../controllers/contactController.js';
import { requireAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', submitContactForm);
router.post('/test-cron', addTestContact);
router.get('/test-submit', testSubmitFromBrowser);
router.get('/', requireAuth, getContacts);
router.post('/bulk-delete', requireAuth, verifyAdmin, bulkDeleteContacts);
router.delete('/:id', requireAuth, verifyAdmin, deleteContact);

export default router;
