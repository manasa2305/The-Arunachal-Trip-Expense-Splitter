import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { securityHeaders } from './middleware/securityHeaders.js';
import { errorHandler } from './middleware/errorHandler.js';
import tripRoutes from './routes/tripRoutes.js';
import participantRoutes from './routes/participantRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import balanceRoutes from './routes/balanceRoutes.js';
import settlementRoutes from './routes/settlementRoutes.js';

dotenv.config();

const app = express();

app.use(securityHeaders);

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/trips', tripRoutes);
app.use('/api/trips', participantRoutes);
app.use('/api/trips', expenseRoutes);
app.use('/api/trips', balanceRoutes);
app.use('/api/settlements', settlementRoutes);

app.use(errorHandler);

export default app;
