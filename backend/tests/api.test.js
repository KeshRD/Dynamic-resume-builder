import request from 'supertest';
import { app, queueService } from '../index.js';

describe('Enterprise Resume Vault Microservice API Test Suite', () => {
  
  test('GET /health - Should return active service health check status', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'active');
    expect(res.body).toHaveProperty('service');
    expect(res.body).toHaveProperty('queueMetrics');
  });

  test('POST /api/v1/vault/generate-pdf - Should validate missing markdown content', async () => {
    const res = await request(app)
      .post('/api/v1/vault/generate-pdf')
      .send({});
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('POST /api/v1/vault/generate-pdf - Should accept job and return 202 status with jobId', async () => {
    const res = await request(app)
      .post('/api/v1/vault/generate-pdf')
      .send({
        markdownContent: '# Keshara Roshaka\nSoftware Engineer',
        template: 'executive',
        metadata: {
          fullName: 'Keshara Roshaka',
          title: 'Software Engineer',
          email: 'kesh@example.com',
          github: 'KeshRD'
        }
      });

    expect(res.statusCode).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('jobId');
    expect(res.body.status).toBe('queued');
    expect(res.body).toHaveProperty('statusUrl');
  });

  test('GET /api/v1/vault/jobs/:jobId - Should return job status or 404 for invalid jobId', async () => {
    const invalidRes = await request(app).get('/api/v1/vault/jobs/invalid_job_999');
    expect(invalidRes.statusCode).toBe(404);

    // Create a job directly in queueService to test retrieval
    const jobInfo = await queueService.addJob({
      markdownContent: '# Test User',
      template: 'modern'
    });

    const validRes = await request(app).get(`/api/v1/vault/jobs/${jobInfo.jobId}`);
    expect(validRes.statusCode).toBe(200);
    expect(validRes.body.jobId).toBe(jobInfo.jobId);
    expect(['queued', 'processing', 'completed', 'failed']).toContain(validRes.body.status);
  });

  test('GET /metrics - Should enforce Basic Auth headers', async () => {
    const resUnauth = await request(app).get('/metrics');
    expect(resUnauth.statusCode).toBe(401);

    const resAuth = await request(app)
      .get('/metrics')
      .set('Authorization', 'Basic ' + Buffer.from('keshana:roro12345678').toString('base64'));
    
    expect(resAuth.statusCode).toBe(200);
    expect(resAuth.text).toContain('total_pdf_generated_count');
  });

});
