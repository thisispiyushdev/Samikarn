import express from 'express';
import { getBootstrapPayload } from '../utils/cacheWarmer.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const data = await getBootstrapPayload(req);
    // RAM snapshot stays ultra-fast and is invalidated on every admin write; avoid long browser HTTP caching.
    res.set('Cache-Control', 'no-cache, must-revalidate');
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
