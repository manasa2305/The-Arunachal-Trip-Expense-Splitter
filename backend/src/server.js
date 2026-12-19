import app from './app.js';
import { ensureDatabaseInitialized } from './config/initDb.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await ensureDatabaseInitialized();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    console.error('Make sure DATABASE_URL is set in your .env file');
    process.exit(1);
  }
}

start();
