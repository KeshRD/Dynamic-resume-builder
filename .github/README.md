<div align="center">

<img src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
<img src="https://img.shields.io/badge/Express.js-5.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js"/>
<img src="https://img.shields.io/badge/BullMQ-Async%20Queue-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="BullMQ"/>
<img src="https://img.shields.io/badge/Swagger-OpenAPI%203.0-85EA2D?style=for-the-badge&logo=swagger&logoColor=black" alt="Swagger"/>
<img src="https://img.shields.io/badge/Puppeteer-Headless%20Chrome-40B5A4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Puppeteer"/>
<img src="https://img.shields.io/badge/Prometheus-Monitored-E6522C?style=for-the-badge&logo=prometheus&logoColor=white" alt="Prometheus"/>
<img src="https://img.shields.io/badge/Grafana-Cloud-F46800?style=for-the-badge&logo=grafana&logoColor=white" alt="Grafana"/>
<img src="https://img.shields.io/badge/Jest-Unit%20Tests-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest"/>

<br/><br/>

# 🔒 Enterprise Cloud-Native Resume Vault Microservice

**An enterprise-grade, asynchronous microservice engine for compiling Markdown resumes into styled print-ready A4 PDFs — featuring a decoupled async task queue, multi-template Handlebars engine, OpenAPI/Swagger docs, Supabase cloud storage, and live Prometheus/Grafana telemetry.**

*Built with Express, BullMQ, Puppeteer & Handlebars — optimized for Docker, Kubernetes, and Hugging Face Spaces.*

<br/>

[Features](#-features) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [API Reference](#-api-reference) · [Observability](#-observability--monitoring) · [Testing](#-testing)

<br/>

</div>

---

## 📖 Architecture Overview

```
[ Frontend Client ] 
       │
       ▼  (POST /api/v1/vault/generate-pdf)
[ Express API Gateway ] ──────► [ Interactive Swagger Docs @ /api-docs ]
       │
       ├── (Enqueues Job) ──► [ Async Job Queue Engine (BullMQ + Redis / Memory Fallback) ]
       │                                     │
       │                                     ▼
       │                          [ Worker Process (Puppeteer) ]
       │                                     │
       │                                     ▼
       │                          [ Handlebars Multi-Template Compiler ]
       │                                     │
       │                                     ▼
       │                          [ Supabase Cloud Storage Vault ]
       │                                     │
       ▼ (GET /api/v1/vault/jobs/:id)        │
[ Job Status Polling ] ◄─────────────────────┘
       │
       ▼
[ Prometheus Telemetry / Grafana Dashboards ]
```

---

## ✨ Features

| Feature | Description |
|---|---|
| ⚡ **Async Task Queue** | Decoupled job processing via Redis/BullMQ (with automatic in-memory fallback for single-container setups). |
| 🎨 **Multi-Template Engine** | Handlebars templates (`executive`, `modern`, `minimalist`) with dynamic metadata injection. |
| 📑 **OpenAPI / Swagger UI** | Self-documenting interactive API documentation served at `/api-docs`. |
| 🔒 **Cloud Storage Vault** | PDF snapshots stored in private Supabase Cloud Buckets with 15-minute expiring Signed URLs. |
| 🛡️ **DDoS Protection** | Express rate-limiting to restrict traffic bursts to 10 requests per minute per IP. |
| 📊 **Prometheus & Grafana** | Custom telemetry tracking total PDF counts, latency histograms, error counters, and queue depth. |
| 🧪 **Automated Testing** | Integration test suite powered by Jest & Supertest running automatically in GitHub Actions CI. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Runtime & Framework** | Node.js v22 + Express 5.x |
| **Async Task Queue** | BullMQ & ioredis (Dual-mode fallback) |
| **Template Engine** | Handlebars & Marked |
| **PDF Renderer** | Puppeteer (Headless Chromium) |
| **Cloud Storage** | Supabase Storage Vault (Signed URLs) |
| **Documentation** | OpenAPI 3.0 & Swagger UI Express |
| **Monitoring & Telemetry** | Prometheus (`prom-client`) & Grafana Cloud |
| **Container & CI/CD** | Docker, Docker Compose & GitHub Actions CI |

---

## 🚀 Getting Started

### Prerequisites

- Node.js `v18` or higher
- Docker & Docker Compose *(optional for full monitoring & Redis stack)*

### Local Quickstart

**1. Clone the repository**
```bash
git clone https://github.com/KeshRD/Dynamic-resume-builder.git
cd Dynamic-resume-builder
```

**2. Install dependencies & run tests**
```bash
cd backend
npm install
npm test
```

**3. Run full Microservices Stack via Docker Compose**
```bash
# Starts Node app, Redis queue, Prometheus, and Grafana
docker-compose up -d
```

Access the services:
- **Web App**: [http://localhost:7860](http://localhost:7860)
- **Swagger API Docs**: [http://localhost:7860/api-docs](http://localhost:7860/api-docs)
- **Prometheus Dashboard**: [http://localhost:9090](http://localhost:9090)
- **Grafana Dashboard**: [http://localhost:3000](http://localhost:3000)

---

## 📡 API Reference

### 1. Enqueue PDF Generation Job (`POST /api/v1/vault/generate-pdf`)
Dispatches compilation job to worker queue.

```json
{
  "markdownContent": "# Keshara Roshaka\nSoftware Engineer",
  "template": "modern",
  "metadata": {
    "fullName": "Keshara Roshaka",
    "title": "Software Engineer",
    "email": "kesh@example.com",
    "github": "KeshRD"
  }
}
```

**Response (202 Accepted):**
```json
{
  "success": true,
  "message": "PDF compilation job successfully dispatched to background worker queue.",
  "jobId": "job_a1b2c3d4e5f6",
  "status": "queued",
  "statusUrl": "/api/v1/vault/jobs/job_a1b2c3d4e5f6"
}
```

### 2. Poll Job Status (`GET /api/v1/vault/jobs/:jobId`)
Returns status (`queued` | `processing` | `completed` | `failed`) and download URL when finished.

---

## 🧪 Testing

Run the automated integration test suite:
```bash
cd backend
npm test
```

---

<div align="center">

Made with ☕ and Node.js · by **KeshRD**

</div>