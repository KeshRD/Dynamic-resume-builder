// DOM Elements Selection
const templateSelect = document.getElementById('templateSelect');
const templateBadge = document.getElementById('templateBadge');

const fullNameInput = document.getElementById('fullName');
const locationInput = document.getElementById('location');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const githubInput = document.getElementById('github');
const titleInput = document.getElementById('title');

const eduUniInput = document.getElementById('eduUni');
const eduDegreeInput = document.getElementById('eduDegree');
const eduALInput = document.getElementById('eduAL');
const eduOLInput = document.getElementById('eduOL');

const projectsTextInput = document.getElementById('projectsText');
const skillsLangInput = document.getElementById('skillsLang');
const skillsCloudInput = document.getElementById('skillsCloud');
const accomplishmentsTextInput = document.getElementById('accomplishmentsText');
const referencesTextInput = document.getElementById('referencesText');

const generateBtn = document.getElementById('generateBtn');
const loadSampleBtn = document.getElementById('loadSampleBtn');
const resultContainer = document.getElementById('resultContainer');
const statusText = document.getElementById('statusText');
const progressBar = document.getElementById('progressBar');
const downloadLink = document.getElementById('downloadLink');

const tabHtmlBtn = document.getElementById('tabHtmlBtn');
const tabMdBtn = document.getElementById('tabMdBtn');
const htmlPreviewContainer = document.getElementById('htmlPreviewContainer');
const mdPreviewContainer = document.getElementById('mdPreviewContainer');
const htmlPreviewArea = document.getElementById('htmlPreviewArea');
const markdownEditor = document.getElementById('markdownEditor');

const BACKEND_URL = '/api/v1/vault/generate-pdf';
let isManualMarkdownEdit = false;

// Sample Moratuwa CSE Resume Dataset
const sampleCseData = {
    fullName: "Keshana Dewranga",
    location: "Moratuwa, Sri Lanka",
    email: "keshanad.23@cse.mrt.ac.lk",
    phone: "+94 76 903 3466",
    github: "KeshRD",
    title: "Computer Science and Engineering Undergraduate",
    eduUni: "University of Moratuwa (2024 – 2028 Expected)",
    eduDegree: "BSc Engineering(Hons), Computer Science and Engineering",
    eduAL: "Physical Science Stream – Combined Maths, Physics, Chemistry | Results: 3A's, Island Rank: 335 (2023)",
    eduOL: "Results: 9A's",
    projectsText: `### Resource Coordination Platform (RCP) (Disaster Relief System) *(2026 – Present)*
- **Backend API & Database Modeling:** Designed relational database schemas using SQLAlchemy ORM (PostgreSQL) and developed efficient RESTful API routes using FastAPI for core microservices.
- **Mobile App Development:** Built the Volunteer Mobile Application using React Native (Expo), integrating live map navigation, secure JWT authentication, and REST API endpoints.
- **Real-Time Data Integration:** Upgraded the notification system to a real-time push architecture by establishing live WebSocket (Go) connections to frontend clients.
- **Event-Driven Architecture:** Gained hands-on experience in consuming asynchronous data streams routed through RabbitMQ message brokers for instant disaster alerts.
- **Tech Stack:** React Native, Next.js, FastAPI, SQLAlchemy, PostgreSQL, WebSockets, RabbitMQ, Docker

### Lume (Mindfulness & Habit Tracker Mobile App) *(2026)*
- Developed a modern Sinhala-language mindfulness application featuring a meditation timer, reflective journaling, and 7-day mental well-being challenges.
- Integrated Google Gemini API to build a context-aware AI chatbot delivering guidance rooted in Buddhist philosophy.
- Implemented secure user authentication and cloud storage architecture using Supabase for tracking daily progress, photo uploads, and habit formations.
- **Tech Stack:** React Native, Expo, Supabase, Google Gemini API

### PregmaAI (AI Pregnancy Companion) *(2025, 2026)*
#### Web App Version *(2026)*
- Developed an AI-powered healthcare platform for expectant mothers to track daily symptoms, fetal movements, and manage pregnancy milestones efficiently.
- Integrated an intelligent NLP-based AI assistant analyzing user-logged health vitals to generate personalized wellness plans and risk factor alerts.
- Implemented a real-time vital sign tracking dashboard with dynamic data visualization and a localized RAG pipeline providing medically relevant healthcare information.
- **Tech Stack:** React, Tailwind CSS, FastAPI, Gemini API, Recharts, LangChain, PostgreSQL, Git

#### Android Mobile App *(2025)*
- Architected an AI Speech-to-Summary pipeline integrating Android SpeechRecognizer with Hugging Face API (bart-large-cnn-samsum) for real-time doctor consultation summarization, cached locally via Room DB.
- Implemented Firebase Auth and Cloud Firestore real-time listeners for live tracking of pregnancy progress, kick counter, contraction timer, and appointment calendar.

### Bright-Buy (Team Project) *(2025)*
- Developed a full-stack e-commerce application featuring a modern user interface, secure JWT-based authentication, and product image upload capabilities.
- Integrated an AI-powered chatbot to assist customers with real-time product inquiries, enhancing customer support.
- Implemented robust database architecture utilizing PostgreSQL with stored procedures, views, and triggers.
- **Tech Stack:** React, PostgreSQL, Node.js, Express, Chart.js, Axios`,
    skillsLang: "JavaScript, TypeScript, Python, SQL, Go, Java, React.js, FastAPI, Next.js, React Native",
    skillsCloud: "PostgreSQL, MySQL, AWS, Docker, Kubernetes, Supabase, Firebase, Git, GitHub, Postman, Figma",
    accomplishmentsText: `- **Finalist**, **SLIOT 2025** national IoT competition (contributed to "Ceylon Riya" Kotlin Mobile app development) *(2025)*
- **Semi-Finalist**, **IDEALIZE 2025** Web and App Development Competition, organized by AIESEC *(2025)*
- **Certifications:** SLIOT Finalist – SLT MOBITEL | Semi-Finalist - IDEALIZE 2025
- **Volunteer Experience:** Compering Team Lead (Gammaddata IEEE API), MC - Octwave 2.0 Finals, OC Member (SLT Robogames, SLIOT, Hit the Ground)`,
    referencesText: `**Prof. Dulani Meedeniya**
Department of Computer Science and Engineering, Faculty of Engineering, University of Moratuwa, Sri Lanka.
*Email:* dulanim@cse.mrt.ac.lk

**Dr. Adeesha Wijayasiri**
Department of Computer Science and Engineering, Faculty of Engineering, University of Moratuwa, Sri Lanka.
*Email:* adeeshaw@cse.mrt.ac.lk`
};

// Fill inputs with data object
function loadDataIntoInputs(data) {
    fullNameInput.value = data.fullName || '';
    locationInput.value = data.location || '';
    emailInput.value = data.email || '';
    phoneInput.value = data.phone || '';
    githubInput.value = data.github || '';
    titleInput.value = data.title || '';

    eduUniInput.value = data.eduUni || '';
    eduDegreeInput.value = data.eduDegree || '';
    eduALInput.value = data.eduAL || '';
    eduOLInput.value = data.eduOL || '';

    projectsTextInput.value = data.projectsText || '';
    skillsLangInput.value = data.skillsLang || '';
    skillsCloudInput.value = data.skillsCloud || '';
    accomplishmentsTextInput.value = data.accomplishmentsText || '';
    referencesTextInput.value = data.referencesText || '';

    isManualMarkdownEdit = false;
    updateMarkdownFromForm();
}

// Synthesize Markdown text from structured form fields
function generateMarkdownFromForm() {
    const name = fullNameInput.value || 'Keshana Dewranga';
    const title = titleInput.value || 'Computer Science & Engineering Undergraduate';
    const uni = eduUniInput.value || 'University of Moratuwa (2024 – 2028 Expected)';
    const degree = eduDegreeInput.value || 'BSc Engineering(Hons), Computer Science and Engineering';
    const al = eduALInput.value || "Physical Science Stream – Combined Maths, Physics, Chemistry | Results: 3A's, Island Rank: 335";
    const ol = eduOLInput.value || "Results: 9A's";

    let md = `## Education\n\n`;
    md += `### ${uni}\n`;
    md += `**${degree}**\n\n`;
    if (al) md += `- **G.C.E. Advanced Level (2023):** ${al}\n`;
    if (ol) md += `- **G.C.E. Ordinary Level:** ${ol}\n`;

    md += `\n---\n\n## Projects\n\n`;
    md += `${projectsTextInput.value || 'Add project descriptions...'}\n`;

    md += `\n---\n\n## Skills and Technologies\n\n`;
    if (skillsLangInput.value) md += `- **Languages & Frameworks:** ${skillsLangInput.value}\n`;
    if (skillsCloudInput.value) md += `- **Databases, DevOps & Tools:** ${skillsCloudInput.value}\n`;
    md += `- **Core CS:** Data Structures & Algorithms, OOP, Database Systems, Software Engineering\n`;
    md += `- **Soft Skills:** Team Collaboration, Problem Solving, Time Management, Technical Communication, Adaptability\n`;

    if (accomplishmentsTextInput.value.trim()) {
        md += `\n---\n\n## Accomplishments & Leadership\n\n`;
        md += `${accomplishmentsTextInput.value}\n`;
    }

    if (referencesTextInput.value.trim()) {
        md += `\n---\n\n## References\n\n`;
        md += `${referencesTextInput.value}\n`;
    }

    return md;
}

// Update Markdown & Live HTML Preview
function updateMarkdownFromForm() {
    if (isManualMarkdownEdit) return;

    const mdContent = generateMarkdownFromForm();
    markdownEditor.value = mdContent;
    renderHtmlPreview(mdContent);
}

// Render HTML Preview in right-hand column
function renderHtmlPreview(markdownText) {
    if (window.marked) {
        htmlPreviewArea.innerHTML = marked.parse(markdownText || '');
    } else {
        htmlPreviewArea.textContent = markdownText;
    }
}

// Event listeners for structured inputs
[fullNameInput, locationInput, emailInput, phoneInput, githubInput, titleInput,
 eduUniInput, eduDegreeInput, eduALInput, eduOLInput,
 projectsTextInput, skillsLangInput, skillsCloudInput, accomplishmentsTextInput, referencesTextInput].forEach(input => {
    input.addEventListener('input', () => {
        isManualMarkdownEdit = false;
        updateMarkdownFromForm();
    });
});

// Markdown direct editor handler
markdownEditor.addEventListener('input', () => {
    isManualMarkdownEdit = true;
    renderHtmlPreview(markdownEditor.value);
});

// Template selector badge update
templateSelect.addEventListener('change', () => {
    const selectedText = templateSelect.options[templateSelect.selectedIndex].text;
    templateBadge.textContent = `Theme: ${selectedText.split('(')[0].replace(/[^a-zA-Z0-9 ]/g, '').trim()}`;
});

// Tab switching (Rendered HTML vs Raw Markdown)
tabHtmlBtn.addEventListener('click', () => {
    tabHtmlBtn.className = "text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white transition";
    tabMdBtn.className = "text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-gray-200 transition";
    htmlPreviewContainer.classList.remove('hidden');
    mdPreviewContainer.classList.add('hidden');
});

tabMdBtn.addEventListener('click', () => {
    tabMdBtn.className = "text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white transition";
    tabHtmlBtn.className = "text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-gray-200 transition";
    mdPreviewContainer.classList.remove('hidden');
    htmlPreviewContainer.classList.add('hidden');
});

// "Load Moratuwa CSE Sample CV" Button
loadSampleBtn.addEventListener('click', () => {
    loadDataIntoInputs(sampleCseData);
    statusText.textContent = "✨ Moratuwa CSE Sample CV loaded successfully! Click generate to compile PDF.";
    resultContainer.classList.remove('hidden');
    downloadLink.classList.add('hidden');
    progressBar.style.width = "100%";
});

// Initial sample data load
loadDataIntoInputs(sampleCseData);

// Asynchronous Job Polling Handler
async function pollJobStatus(jobId) {
    const maxAttempts = 35;
    let attempts = 0;

    const pollInterval = setInterval(async () => {
        attempts++;
        try {
            const response = await fetch(`/api/v1/vault/jobs/${jobId}`);
            const data = await response.json();

            if (data.status === 'processing') {
                statusText.textContent = "⚙️ Worker compiling Academic Puppeteer HTML to A4 PDF Buffer...";
                progressBar.style.width = "65%";
            } else if (data.status === 'completed' && data.result) {
                clearInterval(pollInterval);
                statusText.textContent = "✅ Academic CV Snapshot Sync Complete! Link expires in 15 mins.";
                progressBar.style.width = "100%";
                downloadLink.href = data.result.downloadUrl;
                downloadLink.classList.remove('hidden');
                generateBtn.disabled = false;
                generateBtn.innerHTML = "<span>🚀 Dispatch Async Job & Vault PDF</span>";
            } else if (data.status === 'failed') {
                clearInterval(pollInterval);
                statusText.textContent = `❌ Compilation Failed: ${data.error || 'Worker execution error'}`;
                progressBar.style.width = "0%";
                generateBtn.disabled = false;
                generateBtn.innerHTML = "<span>🚀 Dispatch Async Job & Vault PDF</span>";
            }

            if (attempts >= maxAttempts) {
                clearInterval(pollInterval);
                statusText.textContent = "⚠️ Timeout: Job compilation taking longer than expected.";
                generateBtn.disabled = false;
                generateBtn.innerHTML = "<span>🚀 Dispatch Async Job & Vault PDF</span>";
            }

        } catch (err) {
            console.error("Polling Error:", err);
        }
    }, 1000);
}

// Generate PDF Button Click Handler
generateBtn.addEventListener('click', async () => {
    const finalMarkdown = markdownEditor.value || generateMarkdownFromForm();

    resultContainer.classList.remove('hidden');
    downloadLink.classList.add('hidden');
    statusText.textContent = "⏳ Job Dispatched to Background Worker Queue...";
    progressBar.style.width = "20%";
    generateBtn.disabled = true;
    generateBtn.innerHTML = "<span>Processing Queue...</span>";

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                markdownContent: finalMarkdown,
                template: templateSelect.value,
                metadata: {
                    fullName: fullNameInput.value,
                    location: locationInput.value,
                    email: emailInput.value,
                    phone: phoneInput.value,
                    github: githubInput.value,
                    title: titleInput.value
                }
            })
        });

        const data = await response.json();

        if (data.success && data.jobId) {
            statusText.textContent = `📥 Job Queued (ID: ${data.jobId.slice(0, 10)}...). Worker rendering PDF...`;
            progressBar.style.width = "40%";
            pollJobStatus(data.jobId);
        } else {
            statusText.textContent = `❌ Dispatch Failed: ${data.error || 'Unknown error'}`;
            generateBtn.disabled = false;
            generateBtn.innerHTML = "<span>🚀 Dispatch Async Job & Vault PDF</span>";
        }

    } catch (error) {
        console.error("Frontend Dispatch Error:", error);
        statusText.textContent = "❌ Network Error: Could not connect to the Vault API Gateway.";
        generateBtn.disabled = false;
        generateBtn.innerHTML = "<span>🚀 Dispatch Async Job & Vault PDF</span>";
    }
});