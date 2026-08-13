import fs from 'fs';
import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import rateLimit from 'express-rate-limit';
import client from 'prom-client';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import ws from 'ws';

if (!globalThis.WebSocket) {
  globalThis.WebSocket = ws;
}

/**
 * Auto-detect Puppeteer Chromium/Chrome executable path across Linux & Windows environments.
 */
function getPuppeteerExecutablePath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  
  if (fs.existsSync('/usr/bin/chromium')) {
    return '/usr/bin/chromium';
  }
  if (fs.existsSync('/usr/bin/google-chrome')) {
    return '/usr/bin/google-chrome';
  }

  const windowsPaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];

  for (const p of windowsPaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }

  return undefined;
}

import { renderResumeHtml } from './services/templateService.js';
import { queueService } from './services/queueService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 7860;

// ==========================================
// 1. Telemetry & Metrics (Prometheus)
// ==========================================
const register = client.register;
client.collectDefaultMetrics({ register });

const pdfGenerationCounter = new client.Counter({
  name: 'total_pdf_generated_count',
  help: 'Total PDFs compiled and archived by the vault engine'
});

const pdfDurationHistogram = new client.Histogram({
  name: 'pdf_generation_duration_seconds',
  help: 'Time spent rendering PDF document in seconds',
  buckets: [1, 3, 5, 10, 15, 20, 30]
});

const pdfGenerationErrorsCounter = new client.Counter({
  name: 'pdf_generation_errors_total',
  help: 'Total errors encountered during compilation and upload'
});

const activeJobsGauge = new client.Gauge({
  name: 'queue_active_jobs_count',
  help: 'Number of active PDF generation jobs in queue'
});

// Update gauge metrics periodically
setInterval(() => {
  const metrics = queueService.getMetrics();
  activeJobsGauge.set(metrics.activeJobs);
}, 2000);

// ==========================================
// 2. Security & Rate Limiting
// ==========================================
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // max 10 requests per minute per IP
  message: {
    status: 429,
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please wait a minute before creating more resume snapshots.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.set('trust proxy', 1);
app.use('/api/v1/vault/generate-pdf', limiter);

// Health check route
app.get('/health', (req, res) => {
  res.json({
    status: "active",
    service: "Cloud-Native Document Snapshot Engine & Storage Vault",
    queueMetrics: queueService.getMetrics()
  });
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Initialize Supabase Storage Client
const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'placeholder-key';
const supabase = createClient(supabaseUrl, supabaseKey);

// ==========================================
// 3. Swagger OpenAPI Specification
// ==========================================
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Cloud-Native Resume Vault API',
      version: '1.0.0',
      description: 'Enterprise Asynchronous Microservice Engine for Dynamic Resume Compilation & Secure Vault Archiving'
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Local Development Engine'
      }
    ]
  },
  apis: ['./index.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ==========================================
// 4. Register Queue Worker Processor
// ==========================================
queueService.setProcessor(async (job) => {
  const endTimer = pdfDurationHistogram.startTimer();
  const { markdownContent, template = 'executive', metadata = {} } = job.data;

  if (!markdownContent) {
    pdfGenerationErrorsCounter.inc();
    throw new Error("Validation Failed: 'markdownContent' field is strictly required.");
  }

  let browser = null;
  try {
    // Render Handlebars HTML Template with styling
    const completeHtmlPage = await renderResumeHtml({ markdownContent, template, metadata });

    const launchOptions = {
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    };
    const execPath = getPuppeteerExecutablePath();
    if (execPath) {
      launchOptions.executablePath = execPath;
    }

    browser = await puppeteer.launch(launchOptions);

    const page = await browser.newPage();
    await page.setContent(completeHtmlPage, { waitUntil: 'networkidle0' });
    await page.evaluateHandle('document.fonts.ready');

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0.4in', right: '0.4in', bottom: '0.4in', left: '0.4in' }
    });

    await browser.close();
    browser = null;

    const uniqueId = crypto.randomBytes(16).toString('hex');
    const fileName = `resume_${uniqueId}.pdf`;

    const bucketName = process.env.BUCKET_NAME || 'resumes';
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true
      });

    if (uploadError) {
      console.error("Supabase Storage Error:", uploadError);
      throw new Error(`Cloud Vault Upload Failed: ${uploadError.message}`);
    }

    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 900); // 15 minutes TTL

    if (signedUrlError) {
      console.error("Signed URL Error:", signedUrlError);
      throw new Error(`Signed URL Generation Failed: ${signedUrlError.message}`);
    }

    pdfGenerationCounter.inc();
    endTimer();

    return {
      fileName,
      downloadUrl: signedUrlData.signedUrl,
      template,
      expiresIn: '15 minutes'
    };

  } catch (err) {
    endTimer();
    pdfGenerationErrorsCounter.inc();
    if (browser) await browser.close();
    throw err;
  }
});

// ==========================================
// 5. REST API Endpoints
// ==========================================

/**
 * @openapi
 * /:
 *   get:
 *     summary: Health Check Endpoint
 *     responses:
 *       200:
 *         description: Engine running state
 */
app.get('/', (req, res) => {
  res.json({
    status: "active",
    service: "Cloud-Native Document Snapshot Engine & Storage Vault",
    queueMetrics: queueService.getMetrics()
  });
});

/**
 * @openapi
 * /api/v1/vault/generate-pdf:
 *   post:
 *     summary: Enqueue Asynchronous PDF Generation Job
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - markdownContent
 *             properties:
 *               markdownContent:
 *                 type: string
 *               template:
 *                 type: string
 *                 enum: [executive, modern, minimalist]
 *               metadata:
 *                 type: object
 *     responses:
 *       202:
 *         description: Job accepted and queued
 */
app.post('/api/v1/vault/generate-pdf', async (req, res) => {
  const { markdownContent, template = 'executive', metadata = {} } = req.body;

  if (!markdownContent) {
    return res.status(400).json({ error: "Validation Failed: 'markdownContent' field is strictly required." });
  }

  try {
    const jobResult = await queueService.addJob({ markdownContent, template, metadata });
    
    return res.status(202).json({
      success: true,
      message: "PDF compilation job successfully dispatched to background worker queue.",
      jobId: jobResult.jobId,
      status: jobResult.status,
      statusUrl: `/api/v1/vault/jobs/${jobResult.jobId}`
    });
  } catch (err) {
    console.error("Queue Dispatch Error:", err);
    return res.status(500).json({ error: "Failed to dispatch compilation job to queue engine." });
  }
});

/**
 * @openapi
 * /api/v1/vault/jobs/{jobId}:
 *   get:
 *     summary: Query Async Job Status
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job status report
 *       404:
 *         description: Job not found
 */
app.get('/api/v1/vault/jobs/:jobId', (req, res) => {
  const jobStatus = queueService.getJobStatus(req.params.jobId);

  if (!jobStatus) {
    return res.status(404).json({ error: "Job ID not found or expired." });
  }

  return res.status(200).json({
    success: true,
    ...jobStatus
  });
});

/**
 * @openapi
 * /metrics:
 *   get:
 *     summary: Prometheus Telemetry Stream (Protected)
 *     responses:
 *       200:
 *         description: Prometheus metric text stream
 *       401:
 *         description: Authentication required
 */
app.get('/metrics', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Secure Metrics"');
    return res.status(401).send('Authentication required');
  }

  const auth = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
  const username = auth[0];
  const password = auth[1];

  if (username === 'keshana' && password === 'roro12345678') {
    try {
      res.set('Content-Type', register.contentType);
      res.end(await register.metrics());
    } catch (err) {
      res.status(500).send(err.message);
    }
  } else {
    res.setHeader('WWW-Authenticate', 'Basic realm="Secure Metrics"');
    return res.status(401).send('Invalid credentials');
  }
});

// Export app for unit tests
export { app, queueService };

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Enterprise Vault Engine listening on http://localhost:${PORT}`);
    console.log(`📑 OpenAPI / Swagger UI available at http://localhost:${PORT}/api-docs`);
  });
}