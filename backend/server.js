import express from 'express';
import cors from 'cors';
import authRoutes from './src/routes/auth.js';
import enquiryRoutes from './src/routes/enquiry.js';
import erpRoutes from './src/routes/erp.js';

// Criti Care API server — a standalone backend, separate from the frontend.
// Run with `npm run dev` (watch) or `npm start`.

const app = express();
const PORT = process.env.PORT || 5000;

// Only allow the configured frontend origin(s) to call the API.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // Allow non-browser clients (curl, server-to-server) which send no Origin.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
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
