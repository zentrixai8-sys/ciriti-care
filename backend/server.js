import express from 'express';
import cors from 'cors';
import authRoutes from './src/routes/auth.js';
import enquiryRoutes from './src/routes/enquiry.js';
import erpRoutes from './src/routes/erp.js';

// Criti Care API server — a standalone backend, separate from the frontend.
// Run with `npm run dev` (watch) or `npm start`.

const app = express();
const PORT = process.env.PORT || 5000;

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
  })
);
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'criticare-backend' }));

// Routes
app.use('/api', authRoutes);
app.use('/api', enquiryRoutes);
app.use('/api/erp', erpRoutes);

app.listen(PORT, () => {
  console.log(`Criti Care API listening on http://localhost:${PORT}`);
});
