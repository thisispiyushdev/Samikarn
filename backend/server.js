import app from './src/app.js';
import dotenv from 'dotenv';
import { warmImageCaches } from './src/utils/cacheWarmer.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  // Pre-warm metadata & WebP image caches sequentially in the background
  // so real visitors get millisecond responses immediately.
  setTimeout(() => {
    warmImageCaches().catch(() => {});
  }, 1000);
});

export default app;
