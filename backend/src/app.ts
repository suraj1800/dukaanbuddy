import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { generalLimiter } from './middleware/rateLimiter';
import { auditLogger } from './middleware/auditLogger';
import { errorHandler } from './middleware/errorHandler';
import apiRoutes from './routes';

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN,
  credentials: true
}));

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Audit Logging (masks raw voice transcripts for DPDP compliance)
app.use(auditLogger);

// Global Rate Limiting
app.use(generalLimiter);

// Mount API routes under /api
app.use('/api', apiRoutes);

// Root route redirect/info
app.get('/', (req, res) => {
  res.json({
    name: 'Smart Kirana AI Backend API',
    tagline: 'Speak. Confirm. Save.',
    docs: '/api/health',
    version: '1.0.0'
  });
});

// Centralized error handler
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(env.PORT, () => {
    console.log(`[SmartKiranaBackend] Server running on http://localhost:${env.PORT}`);
    console.log(`[SmartKiranaBackend] API Base: http://localhost:${env.PORT}/api`);
  });
}

export default app;
