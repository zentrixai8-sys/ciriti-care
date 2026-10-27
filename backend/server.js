import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import authRoutes from './src/routes/auth.js';
import enquiryRoutes from './src/routes/enquiry.js';
import erpRoutes from './src/routes/erp.js';

// Criti Care API server — a standalone backend, separate from the frontend.
// Run with `npm run dev` (watch) or `npm start`.

const app = express();
const PORT = process.env.PORT || 5000;

// ───────────────────────── SECURITY MIDDLEWARE ─────────────────────────

// HTTPS Enforcement — redirect HTTP to HTTPS in production
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && req.header('x-forwarded-proto') !== 'https') {
    return res.redirect(301, `https://${req.header('host')}${req.url}`);
  }
  next();
});

// Security Headers (Helmet) — prevents common attacks
app.use(helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'self'"] } },
  xContentTypeOptions: { noSniff: true },
  xFrameOptions: { action: 'deny' },
  xXssProtection: { mode: 'block' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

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

// Rate limiting — prevent brute-force attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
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
  keyGenerator: (req) => req.body?.email || req.ip, // rate limit by email or IP
});

// Apply general rate limiter to all API routes
app.use('/api', limiter);

// Export login limiter for use in auth routes
export { loginLimiter };

// ───────────────────────── CORS CONFIGURATION ─────────────────────────
// Allowed frontend origins. CORS_ORIGIN is a comma-separated list; each entry may
// use "*" as a wildcard (e.g. "https://*.vercel.app"), and a lone "*" allows all.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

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
      // Allow non-browser clients (curl, server-to-server) which send no Origin.
      if (!origin || originMatches(origin)) return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ───────────────────────── BODY PARSING ─────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'criticare-backend' }));

// ───────────────────────── ROUTES ─────────────────────────
app.use('/api', authRoutes);
app.use('/api', enquiryRoutes);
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

app.listen(PORT, () => {
  console.log(`Criti Care API listening on http://localhost:${PORT}`);
});
