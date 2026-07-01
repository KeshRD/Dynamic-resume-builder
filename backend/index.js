import express from 'express';
import cors from 'cors';
import { marked } from 'marked';
import puppeteer from 'puppeteer';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
//DDOS attack fix karana limiter eka hadanna meka Import කරගන්න
import rateLimit from 'express-rate-limit';

import client from 'prom-client'; //for prometheus metrics
const register = client.register; // <-- මේ කෑල්ල අනිවාර්යයෙන්ම තියෙන්න ඕනේ මචං!

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// .env ෆයිල් එක කියවන්න
dotenv.config();

const app = express();
const PORT = process.env.PORT || 7860;



//////////////////////////For prometheus metrices////////////////////////////////////////////



// ඩිෆෝල්ට් සිස්ටම් මෙට්‍රික්ස් (CPU, RAM භාවිතය, Event Loop lag) කලෙක්ට් කරන්න පටන් ගන්නවා
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ register: client.register });

// 💡 Custom Metric 1: PDF කීයක් හැදුනද කියලා ලයිව් ගණන් කරන්න (Counter)
const pdfGenerationCounter = new client.Counter({
  name: 'total_pdf_generated_count',
  help: 'අපේ ඇප් එකෙන් ජෙනරේට් කරපු මුළු PDF ගණන'
});

// 💡 Custom Metric 2: PDF එකක් හදන්න සර්වර් එකට කොච්චර වෙලාවක් යනවද කියලා මනින්න (Histogram)
const pdfDurationHistogram = new client.Histogram({
  name: 'pdf_generation_duration_seconds',
  help: 'PDF එකක් ජෙනරේට් වෙන්න ගතවන කාලය තත්පර වලින්',
  buckets: [1, 3, 5, 10, 15, 20, 30] // තත්පර සීමාවන් (Puppeteer වලට සාමාන්‍යයෙන් වෙලාව යන නිසා)
});


// 💡 Custom Metric 3: PDF හැදෙද්දී වෙන එරර් ගණන් කරන්න (Errors Signal)
const pdfGenerationErrorsCounter = new client.Counter({
  name: 'pdf_generation_errors_total',
  help: 'PDF ජෙනරේට් වෙද්දී සිදුවූ මුළු එරර් ගණන'
});




// 2. Rate Limiter එක කන්ෆිගර් කරන්න
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // විනාඩි 1ක කාලයක් (1 minute in milliseconds)
  max: 5, // ඒ විනාඩිය ඇතුලත එකම IP එකකින් එවිය හැක්කේ උපරිම රික්වෙස්ට් 5ක් පමණි
  message: {
    status: 429,
    error: 'Too many requests',
    message: 'මචං උඹ විනාඩියකට වඩා වැඩි වාර ගණනක් PDF හදන්න ට්‍රයි කරා. කරුණාකර විනාඩියක් ඉඳලා ආයෙත් ට්‍රයි කරන්න! 🛑'
  },
  
  standardHeaders: true, // Rate limit info headers ටික (X-RateLimit-Limit, X-RateLimit-Remaining) රෙස්පොන්ස් එකට එකතු කරනවා
  legacyHeaders: false, // පරණ X-RateLimit-* headers අයින් කරනවා
});
app.set('trust proxy', 1); // ඔබේ සර්වර් එක proxy එකක් හරහා ධාවනය වුවහොත්, IP address එක හරි ලෙස ලබා ගැනීමට
app.use('/api/v1/vault/generate-pdf',limiter);

// Middleware සෙට් කිරීම
app.use(cors());
// සර්වර් එකට කියනවා frontend ෆෝල්ඩරේ තියෙන static ෆයිල්ස් බ්‍රවුසර් එකට පෙන්වන්න කියලා
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Supabase Client එක Initialize කිරීම
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Executive CSS Layout Styling (Print optimized)
const resumeStyles = `
<style>
  body {
    font-family: 'Arial', sans-serif;
    color: #333;
    line-height: 1.5;
    padding: 40px;
    max-width: 800px;
    margin: 0 auto;
  }
  h1 { font-size: 28px; color: #1a365d; margin-bottom: 5px; text-transform: uppercase; border-bottom: 2px solid #2b6cb0; padding-bottom: 10px; }
  h2 { font-size: 20px; color: #2b6cb0; margin-top: 25px; margin-bottom: 10px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
  h3 { font-size: 16px; color: #4a5568; margin-top: 15px; margin-bottom: 5px; }
  p { margin: 0 0 10px 0; }
  ul { margin: 0 0 15px 0; padding-left: 20px; }
  li { margin-bottom: 5px; }
  hr { border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0; }
  @media print {
    body { padding: 0; margin: 0; }
    h1, h2, h3 { page-break-after: avoid; }
  }
</style>
`;

// Health Check Endpoint
app.get('/', (req, res) => {
  res.json({ status: "active", message: "Secure Markdown-to-PDF Snapshot Vault Engine running smoothly." });
});

// Primary Core Endpoint: PDF Generation & Vault Upload
app.post('/api/v1/vault/generate-pdf', async (req, res) => {

// 🔥 1. වෙලාව මනින්න පටන් ගන්නවා
  const endTimer = pdfDurationHistogram.startTimer();

  const { markdownContent } = req.body;

  if (!markdownContent) {
    return res.status(400).json({ error: "Validation Failed: 'markdownContent' field is strictly required." });
  }

  let browser = null;

  try {
    // 1. Markdown එක HTML බවට හරවන්න
    const rawHtml = await marked.parse(markdownContent);
    const completeHtmlPage = `<!DOCTYPE html><html><head><meta charset="utf-8">${resumeStyles}</head><body>${rawHtml}</body></html>`;

    


    browser = await puppeteer.launch({
        headless: 'new',
        // 🚨IMPORTANT : If you run this on local host remember to change this executable to commented path

       // executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu'
        ]
      });

    const page = await browser.newPage();
    
    // HTML content එක බ්‍රවුසර් එකට ඇතුල් කරන්න
    await page.setContent(completeHtmlPage, { waitUntil: 'networkidle0' });

    // CSS/Fonts ලෝඩ් වෙනකම් පොඩි වෙලාවක් ඉන්න
    await page.evaluateHandle('document.fonts.ready');

    // සිරාවටම A4 Size එකට Print-ready PDF එකක් බෆර් එකකට (Memory) ගන්න
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0.4in', right: '0.4in', bottom: '0.4in', left: '0.4in' }
    });

    // බ්‍රවුසර් එක වහන්න
    await browser.close();
    browser = null;

    // 3. හැදුණු PDF එකට Unique File Name එකක් හදන්න (Security)
    const uniqueId = crypto.randomBytes(16).toString('hex');
    const fileName = `resume_${uniqueId}.pdf`;

    // 4. Supabase Cloud Storage එකට PDF එක push කරන්න
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(process.env.BUCKET_NAME)
      .upload(fileName, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true
      });

    if (uploadError) {
      console.error("Supabase Upload Error:", uploadError);
      return res.status(500).json({ error: "Cloud Vault Upload Failed.", details: uploadError.message });
    }

    // 5. ⚠️ Security Magic: බාල්දිය Private නිසා, විනාඩි 5කින් Expire වෙන ආරක්ෂිත Signed URL එකක් ජෙනරේට් කරන්න
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(process.env.BUCKET_NAME)
      .createSignedUrl(fileName, 300); // 300 seconds = 5 minutes

    if (signedUrlError) {
      console.error("Signed URL Generation Error:", signedUrlError);
      return res.status(500).json({ error: "Failed to generate secure snapshot token access.", details: signedUrlError.message });
    }
        // 🔥 2. PDF එක සාර්ථකව හැදුනොත් Counter එක 1කින් වැඩි කරනවා
    pdfGenerationCounter.inc(); 
    
    // 🔥 3. වෙලාව මැනීම අවසන් කරනවා
    endTimer();


    // 6. සාර්ථක ප්‍රතිඵලය යූසර්ට රිටර්න් කරන්න
    return res.status(200).json({
      success: true,
      message: "Snapshot securely archived in cloud vault.",
      fileName: fileName,
      downloadUrl: signedUrlData.signedUrl,
      expiresIn: "15 minutes"
    });



  } catch (error) {
    endTimer();
    pdfGenerationErrorsCounter.inc();
    console.error("Internal Server Crash Error:", error);
    
    // වැරදීමක් වුණොත් බ්‍රවුසර් එක ක්‍රෑෂ් නොවී වහන්න
    if (browser) await browser.close();
    
    return res.status(500).json({ error: "Critical internal system compile error.", details: error.message });
  }
});



// meken thamai mcn HF ta kiyanne menna me username password grafana eken ewwoth witharak metrices link eka yawanna kiyala raw data tika grafana cloud eke thiyena prometheusta
app.get('/metrics', async (req, res) => {
    const authHeader = req.headers.authorization;
    
    // 1. Grafana එකෙන් Auth හෙඩර් එකක් එවලා නැත්නම් 401 Error එකක් යවනවා
    if (!authHeader) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Secure Metrics"');
        return res.status(401).send('Authentication required');
    }

    // 2. Grafana එකෙන් එවපු Base64 කේතය Username සහ Password වලට කඩා ගැනීම
    const auth = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
    const username = auth[0];
    const password = auth[1];

    // 3. උඹට කැමති යූසර්නමේ සහ පාස්වර්ඩ් එකක් මෙතනට දාන්න (Grafana එකට දෙන්න ඕනේ මේවා)
    if (username === 'keshana' && password === 'roro12345678') {
        try {
            res.set('Content-Type', register.contentType);
            res.end(await register.metrics());
        } catch (err) {
            res.status(500).send(err.message);
        }
    } else {
        // 4. දත්ත වැරදි නම් බ්ලොක් කරනවා
        res.setHeader('WWW-Authenticate', 'Basic realm="Secure Metrics"');
        return res.status(401).send('Invalid credentials');
    }
});




// සර්වර් එක ස්ටාර්ට් කිරීම
app.listen(PORT, () => {
  console.log(`🚀 Vault Engine Service successfully bound and listening on http://localhost:${PORT}`);
});