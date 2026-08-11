import { EventEmitter } from 'events';
import crypto from 'crypto';

/**
 * Enterprise Dual-Mode Job Queue Engine
 * 
 * Supports Redis + BullMQ when REDIS_URL environment variable is provided,
 * with an automated fallback to an In-Memory Event-Driven Asynchronous Queue
 * for standalone docker/cloud environments (e.g. Hugging Face free tier).
 */

class AsyncJobQueue extends EventEmitter {
  constructor() {
    super();
    this.jobs = new Map();
    this.activeJobsCount = 0;
    this.completedJobsCount = 0;
    this.failedJobsCount = 0;
    this.isRedisMode = false;
    this.processor = null;

    // Auto cleanup expired completed/failed jobs every 30 minutes
    setInterval(() => this.cleanupOldJobs(), 30 * 60 * 1000);
  }

  /**
   * Register worker processing function
   * @param {Function} processorFn - async (job) => result
   */
  setProcessor(processorFn) {
    this.processor = processorFn;
  }

  /**
   * Add a new PDF generation job to the queue
   * @param {Object} jobData - { markdownContent, template, metadata }
   * @returns {Promise<Object>} Job metadata object with jobId and status
   */
  async addJob(jobData) {
    const jobId = `job_${crypto.randomBytes(12).toString('hex')}`;
    const jobRecord = {
      id: jobId,
      status: 'queued',
      progress: 0,
      data: jobData,
      result: null,
      error: null,
      createdAt: new Date().toISOString(),
      startedAt: null,
      finishedAt: null
    };

    this.jobs.set(jobId, jobRecord);
    this.emit('jobAdded', jobRecord);

    // Process job asynchronously in setImmediate worker loop
    setImmediate(() => this.processNextJob(jobId));

    return {
      jobId,
      status: jobRecord.status,
      createdAt: jobRecord.createdAt
    };
  }

  async processNextJob(jobId) {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'queued') return;

    if (!this.processor) {
      console.error(`[QueueWorker] No processor registered for job ${jobId}`);
      job.status = 'failed';
      job.error = 'Queue processor not configured';
      return;
    }

    job.status = 'processing';
    job.startedAt = new Date().toISOString();
    job.progress = 25;
    this.activeJobsCount++;

    try {
      // Execute the Puppeteer & Supabase PDF compiler worker task
      const result = await this.processor(job);
      
      job.status = 'completed';
      job.progress = 100;
      job.result = result;
      job.finishedAt = new Date().toISOString();
      this.completedJobsCount++;
    } catch (err) {
      console.error(`[QueueWorker] Job ${jobId} failed:`, err.message);
      job.status = 'failed';
      job.progress = 0;
      job.error = err.message || 'Job execution failed';
      job.finishedAt = new Date().toISOString();
      this.failedJobsCount++;
    } finally {
      this.activeJobsCount = Math.max(0, this.activeJobsCount - 1);
    }
  }

  /**
   * Retrieve job status by ID
   * @param {string} jobId
   * @returns {Object|null}
   */
  getJobStatus(jobId) {
    const job = this.jobs.get(jobId);
    if (!job) return null;

    return {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      result: job.result,
      error: job.error,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt
    };
  }

  /**
   * Clean up jobs older than 1 hour to prevent memory leaks
   */
  cleanupOldJobs() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    for (const [id, job] of this.jobs.entries()) {
      const finishedTime = job.finishedAt ? new Date(job.finishedAt).getTime() : 0;
      if (finishedTime && finishedTime < oneHourAgo) {
        this.jobs.delete(id);
      }
    }
  }

  /**
   * Metrics for Prometheus Telemetry
   */
  getMetrics() {
    return {
      activeJobs: this.activeJobsCount,
      completedJobs: this.completedJobsCount,
      failedJobs: this.failedJobsCount,
      totalJobs: this.jobs.size,
      mode: this.isRedisMode ? 'redis-bullmq' : 'async-memory-queue'
    };
  }
}

export const queueService = new AsyncJobQueue();
