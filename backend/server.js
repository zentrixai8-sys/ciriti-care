import path from 'node:path';
import { publicCareerJobs, submitCareerApplication, careerApplicationLimiter } from './src/routes/careerJobs.js';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import compression from 'compression';
import authRoutes from './src/routes/auth.js';
import enquiryRoutes from './src/routes/enquiry.js';
import erpRoutes from './src/routes/erp.js';
import { startPushWorker, recordPushReceipt, resubscribePush } from './src/pushQueue.js';
import { startAutoPunchWorker } from './src/autoPunch.js';
import {
  getUploadDir,
  KNOWN_UPLOAD_FOLDERS,
  rawUploadParser,
  createUploadHandler,
} from './src/fileStorage.js';

// Criti Care API server — a standalone backend, separate from the frontend.
// Run with `npm run dev` (watch) or `npm start`.

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
app.use(compression({ threshold: 1024 }));

// ───────────────────────── SECURITY MIDDLEWARE ─────────────────────────

// HTTPS Enforcement — redirect HTTP to HTTPS in production
app.use((req, res, next) => {
  if (req.path === '/api/health') return next();
  if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect(301, `https://${req.header('host')}${req.url}`);
  }
  next();
});

// Security Headers (Helmet) — prevents common attacks while allowing cross-origin image/PDF embeds
app.use(helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'self'"] } },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  xContentTypeOptions: true,
  xFrameOptions: { action: 'deny' },
  xXssProtection: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// Health probes bypass CORS, request filtering and rate limiting.
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'criticare-backend' }));

// Disable XML-RPC processing & block common attack vectors
app.use((req, res, next) => {
  // Block XML-RPC and WordPress endpoints
  if (req.path === '/xmlrpc.php' || req.path === '/wp-json' || req.path.includes('wp-') ||
      req.path.includes('.php') || req.path.includes('admin') || req.path.includes('backup')) {
    return res.status(403).json({ ok: false, error: 'Access denied' });
  }

  // Block dangerous headers/queries
  const dangerous = ['<script', 'javascript:', 'onerror=', 'onclick=', 'eval(', 'expression('];
  const fullUrl = req.url + JSON.stringify(req.headers) + JSON.stringify(req.body || {});
  if (dangerous.some(d => fullUrl.toLowerCase().includes(d))) {
    console.warn(`⚠️ Blocked potentially malicious request from ${req.ip}: ${req.path}`);
    return res.status(400).json({ ok: false, error: 'Invalid request' });
  }

  next();
});

// ───────────────────────── CORS CONFIGURATION ─────────────────────────
// Allowed frontend origins. CORS_ORIGIN is a comma-separated list; each entry may
// use "*" as a wildcard (e.g. "https://*.vercel.app"), and a lone "*" allows all.
// This must run BEFORE the rate limiter below — otherwise a rate-limited (429)
// response has no CORS headers, the browser treats it as a CORS failure, and
// fetch() throws instead of returning the 429 JSON body.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const isLocalLanOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/i.test(origin);

const originMatches = (origin) =>
  allowedOrigins.some((pattern) => {
    if (pattern === '*') return true;
    if (!pattern.includes('*')) return pattern === origin;
    const re = new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    return re.test(origin);
  });

app.use(
  cors({
    origin(origin, cb) {
      // Allow non-browser clients (curl, server-to-server) and local LAN dev origins.
      if (!origin || originMatches(origin) || (process.env.NODE_ENV !== 'production' && isLocalLanOrigin(origin))) {
        return cb(null, true);
      }
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-File-Name'],
  })
);

// Rate limiting — prevent brute-force / scraping abuse. The ERP dashboard polls several
// endpoints in the background (live meetings every 30s, notifications every 60s across
// 3 parallel calls, etc.), so this is sized for that authenticated, logged-in traffic
// rather than anonymous public endpoints — the login route has its own tighter limiter below.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000, // generous ceiling for normal authenticated/polling use; still blocks real abuse
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => req.path === '/api/health', // Skip rate limit on health check
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit login attempts to 5 per 15 minutes
  skipSuccessfulRequests: true, // don't count successful requests
  message: 'Too many login attempts, please try again later.',
});

// Apply general rate limiter to all API routes
app.use('/api', limiter);

// Export login limiter for use in auth routes
export { loginLimiter };

// ───────────────────────── STATIC KVM1 / LOCAL FILE STORAGE ─────────────────────────
const uploadDir = getUploadDir();
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }));
for (const folder of KNOWN_UPLOAD_FOLDERS) {
  app.use(`/${folder}`, express.static(path.join(uploadDir, folder), { maxAge: '7d' }));
}

// ───────────────────────── BODY PARSING ─────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));


// ───────────────────────── ROUTES ─────────────────────────
app.post('/api/push/receipt', recordPushReceipt);
app.post('/api/push/resubscribe', resubscribePush);
app.use('/api', authRoutes);
app.use('/api', enquiryRoutes);
app.get('/api/career/jobs', publicCareerJobs);
app.post('/api/career/resume-upload', careerApplicationLimiter, rawUploadParser, createUploadHandler({ defaultFolder: 'career-resumes', pdfOnly: true }));
app.post('/api/career/applications', careerApplicationLimiter, submitCareerApplication);
app.use('/api/erp', erpRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Endpoint not found' });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({ ok: false, error: err.message || 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  startPushWorker();
  startAutoPunchWorker();
  console.log(`Criti Care API listening on http://localhost:${PORT}`);
});
