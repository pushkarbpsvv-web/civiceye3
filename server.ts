import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

/**
 * Simple Node.js + Express backend for CivicEye.
 * Stores reports in memory for easy local development without needing a database yet.
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Lightweight in-memory list of newly submitted reports during the server session
const submittedReports: Array<Record<string, unknown>> = [];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Simple health-check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'CivicEye' });
  });

  // Get newly submitted hazard reports from this server session
  app.get('/api/hazards', (_req, res) => {
    res.json({ reports: submittedReports });
  });

  // Save a newly submitted hazard report in memory
  app.post('/api/hazards', (req, res) => {
    const report = req.body as Record<string, unknown> | undefined;
    if (!report || typeof report.id !== 'string' || typeof report.title !== 'string') {
      res.status(400).json({ error: 'Invalid hazard report payload' });
      return;
    }

    submittedReports.unshift(report);
    res.status(201).json({ saved: true, report });
  });

  if (!isProduction) {
    // Development mode: mount Vite middleware so frontend + API run together on port 3000
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: serve built static files from /dist
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicEye server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CivicEye server:', err);
  process.exit(1);
});
