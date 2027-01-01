import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import contactRoutes from './routes/contactRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import subscriberRoutes from './routes/subscriberRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import causeRoutes from './routes/causeRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import bootstrapRoutes from './routes/bootstrapRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
const app = express();

// Trust the proxy (Render, Vercel, etc) for express-rate-limit
app.set('trust proxy', 1);
// Security Middlewares
app.use(helmet({
  frameguard: { action: 'deny' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://checkout.razorpay.com", "https://*.razorpay.com"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com", "https://*.cloudinary.com", "https://*.razorpay.com"],
      connectSrc: ["'self'", "https://*.razorpay.com", "https://api.razorpay.com", "https://lumberjack.razorpay.com"],
      frameSrc: ["'self'", "https://*.razorpay.com", "https://api.razorpay.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: { success: false, message: 'Too many requests created from this IP, please try again after 15 minutes' }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  credentials: true
}));

// Health Check Routes (mounted BEFORE apiLimiter so uptime monitors are never rate-limited)
app.use('/api/health', healthRoutes);
app.use('/health', healthRoutes);

// Apply the rate limiting middleware to API calls only
app.use('/api', apiLimiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
const mountRoutes = (prefix = '') => {
  app.use(`${prefix}/contact`, contactRoutes);
  app.use(`${prefix}/payment`, paymentRoutes);
  app.use(`${prefix}/admin`, adminRoutes);
  app.use(`${prefix}/projects`, projectRoutes);
  app.use(`${prefix}/settings`, settingsRoutes);
  app.use(`${prefix}/media`, mediaRoutes);
  app.use(`${prefix}/subscribers`, subscriberRoutes);
  app.use(`${prefix}/reports`, reportRoutes);
  app.use(`${prefix}/announcements`, announcementRoutes);
  app.use(`${prefix}/testimonials`, testimonialRoutes);
  app.use(`${prefix}/causes`, causeRoutes);
  app.use(`${prefix}/gallery`, galleryRoutes);
  app.use(`${prefix}/bootstrap`, bootstrapRoutes);
  app.use(`${prefix}/event`, eventRoutes);
};

mountRoutes('/api');
// Mount without /api prefix just in case Vercel rewrites strip the prefix when routing to the backend service
mountRoutes('');

// Serve a basic response for the root URL
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Samikaran API is running' });
});

// Fallback for unmatched routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API route not found on backend service' });
});

export default app;
