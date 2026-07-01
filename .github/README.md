
<div align="center">

<img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
<img src="https://img.shields.io/badge/Express.js-4.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js"/>
<img src="https://img.shields.io/badge/Puppeteer-Headless%20Chrome-40B5A4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Puppeteer"/>
<img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker"/>
<img src="https://img.shields.io/badge/Prometheus-Monitored-E6522C?style=for-the-badge&logo=prometheus&logoColor=white" alt="Prometheus"/>
<img src="https://img.shields.io/badge/Grafana-Cloud-F46800?style=for-the-badge&logo=grafana&logoColor=white" alt="Grafana"/>

<br/><br/>

# 🔐 Dynamic Resume Builder

**A high-performance, production-ready Node.js microservice for converting Markdown into polished PDF documents — featuring built-in telemetry, secure metrics endpoints, and live observability dashboards.**

*Built with Express & Puppeteer — optimized for Docker and Hugging Face Spaces deployment.*

<br/>

[Features](#-features) · [Tech Stack](#️-tech-stack) · [Getting Started](#-getting-started) · [API Reference](#-api-reference) · [Observability & Monitoring](#-observability--monitoring) · [Docker & Deployment](#-docker--deployment)

<br/>

<!--
  📸 SCREENSHOT — App UI (top-level preview)
  Recommended: full-width hero screenshot, ~1200px wide, PNG/WebP
-->
<img src="./docs/screenshots/app-ui-preview.png" alt="Vault Engine Service — Application UI" width="850"/>

</div>

---

## 📖 Overview

**Vault Engine Service** is a lightweight, RESTful microservice that exposes a clean API for transforming GitHub-Flavored Markdown into beautifully rendered PDF documents. Perfect for generating resumes or documentation on the fly, it handles heavy headless-browser workflows efficiently and predictably.

This version integrates enterprise-grade monitoring — capturing system metrics securely via Prometheus telemetry and forwarding them to Grafana Cloud with real-time incident alerting, so you always know the state of your service in production.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📄 **Markdown → PDF** | Full GitHub-Flavored Markdown (GFM) rendering via headless Chromium. |
| 🛡️ **Secure Telemetry** | Production metrics endpoints hidden behind a secure HTTP Basic Authentication layer. |
| 📊 **Live Monitoring** | Custom Prometheus instrumentation tracking generation count and API latency. |
| 🚨 **Email Alerting** | Automated failure alerts routed instantly via Grafana Cloud to an administrative mailbox. |
| 🐳 **Dockerized** | One-command build and deploy with a fully optimized, cache-friendly multi-stage Dockerfile. |
| ☁️ **Anti-Sleep Optimization** | Continuous scrape intervals keep the Hugging Face Space runtime hot and active. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js v18+ |
| **Framework** | Express.js |
| **PDF Engine** | Puppeteer (Headless Chromium) |
| **Monitoring & Telemetry** | Prometheus (`prom-client`) & Grafana Cloud |
| **Containerization** | Docker |
| **Deployment Platform** | Hugging Face Spaces (Docker SDK) |

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed locally:

- Node.js `v18` or higher
- npm `v9` or higher
- Docker *(for running containerized builds)*

### Local Setup

**1. Clone the repository**
```bash
git clone https://github.com/KeshRD/Dynamic-resume-builder.git
cd Dynamic-resume-builder
```

**2. Install dependencies**
```bash
cd backend
npm install
```

**3. Configure environment variables**

Create a `.env` file inside the `backend/` directory:
```env
PORT=7860
METRICS_USER=keshana
METRICS_PASS=your_secure_password_here
```

**4. Adjust the Chrome executable path**

> ⚠️ **Note:** For local Windows testing, update the Chrome executable binary path configured at **line 79** in `index.js` to point to your local browser installation before launching.

**5. Start the development server**
```bash
npm start
```
```
🚀 Vault Engine Service successfully bound and listening on http://localhost:7860
```

---

## 📡 API Reference

### 1. Generate PDF Document

Converts raw Markdown payloads into downloadable, binary PDF stream attachments.

```
POST /api/v1/vault/generate-pdf
```

**Headers:** `Content-Type: application/json`

**Request Body:**
```json
{
  "markdownContent": "# My Resume\n\nGenerated via **Vault Engine** microservice!"
}
```

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Returns the generated PDF as a binary `application/pdf` stream. |
| `400 Bad Request` | Payload is missing the mandatory `markdownContent` property. |
| `500 Internal Server Error` | Puppeteer browser orchestration initialization failure. |

### 2. Prometheus Metrics Telemetry

Exposes standard application runtime variables and business metrics.

```
GET /metrics
```

**Headers:** `Authorization: Basic <base64_credentials>`

**Access Control:** Protected via HTTP Basic Authentication. Requires a valid administrative username/password pair matched against the configured environment parameters.

---

## 📊 Observability & Monitoring

The system exposes application-specific state vectors, scraped continuously by a connected Grafana agent.

### Exposed Operational Metrics

| Metric | Type | Description |
|---|---|---|
| `total_pdf_generated_count` | Counter | Monotonically increasing count of aggregate PDF generation completions. |
| `pdf_generation_duration_seconds_sum` | Summary | Runtime layout / computational processing latency. |

### Grafana Cloud Integration & Alerting

- **Scrape Pipeline** — Configured via Grafana Cloud Connections, leveraging authenticated endpoint scrapers polling the app at designated intervals.
- **Dashboard Panes** — Interactive metrics visualizations showing current conversion velocity, load charts, and operational stability.
- **Emergency Infrastructure Alerts** — Pre-configured critical incident conditions tracking application state (`up == 0`). If downstream target hosts remain unavailable across consecutive polling cycles, active notifications trigger instantly to administrators at `alphadew321@gmail.com`.

<br/>

<!--
  📸 SCREENSHOT — Grafana Dashboard Overview
  Recommended: dashboard panel view, ~1000px wide, PNG/WebP
-->
<div align="center">
<img src="./docs/screenshots/grafana-dashboard.png" alt="Grafana Cloud Dashboard — Live Metrics" width="800"/>
<p><em>Live conversion velocity and latency panels in Grafana Cloud</em></p>
</div>

<br/>

<!--
  📸 SCREENSHOT — Grafana Alerting / Incident View
  Recommended: alert rule or notification view, ~1000px wide, PNG/WebP
-->
<div align="center">
<img src="./docs/screenshots/grafana-alerting.png" alt="Grafana Cloud Alerting — Incident Notifications" width="800"/>
<p><em>Real-time incident alerting configuration and notification history</em></p>
</div>

---

## 🐳 Docker & Deployment

The repository includes a robust Dockerfile that performs clean system resource management to correctly spin up Chrome assets inside sandboxed Linux environments.

### Run with Docker (Local)

```bash
# Build the container image
docker build -t vault-engine .

# Launch a locally bound container instance
docker run -p 7860:7860 \
  -e METRICS_USER="keshana" \
  -e METRICS_PASS="securepass123" \
  vault-engine
```

The service will be available locally at **http://localhost:7860**.

### Deploying to Hugging Face Spaces

1. Spin up a new blank **Docker SDK** Space on Hugging Face.
2. Inject the required variables (`METRICS_USER`, `METRICS_PASS`) safely via **Settings → Variables and Secrets**.
3. Link your remote and push:

```bash
git remote add space https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME
git push space main
```

---

<div align="center">

Made with ☕ and Node.js · by **KeshRD**

</div>