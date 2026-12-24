import express from 'express';
import { getBootstrapPayload } from '../utils/cacheWarmer.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const data = await getBootstrapPayload(req);
    res.set('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
