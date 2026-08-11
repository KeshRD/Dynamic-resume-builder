// 1. DOM Elements Selection
const templateSelect = document.getElementById('templateSelect');
const fullNameInput = document.getElementById('fullName');
const titleInput = document.getElementById('title');
const emailInput = document.getElementById('email');
const githubInput = document.getElementById('github');
const skillsInput = document.getElementById('skills');
const projectInput = document.getElementById('project');

const previewArea = document.getElementById('previewArea');
const generateBtn = document.getElementById('generateBtn');
const resultContainer = document.getElementById('resultContainer');
const statusText = document.getElementById('statusText');
const progressBar = document.getElementById('progressBar');
const downloadLink = document.getElementById('downloadLink');

const BACKEND_URL = '/api/v1/vault/generate-pdf';

// 2. Realtime Markdown Synthesis Function
function updateMarkdownPreview() {
    const skillsArray = skillsInput.value.split(',').map(s => s.trim()).filter(s => s !== "");
    let skillsMarkdown = "";
    skillsArray.forEach(skill => {
        skillsMarkdown += `- **${skill}**\n`;
    });

    const markdownTemplate = `# ${fullNameInput.value || 'YOUR NAME'}
## ${titleInput.value || 'Professional Title'}

- **Email:** ${emailInput.value || 'email@example.com'}
- **GitHub:** ${githubInput.value ? `github.com/${githubInput.value}` : 'github.com/username'}

---

## 🛠️ TECHNICAL SKILLS
${skillsMarkdown || '- No skills entered yet.'}

---

## 💼 FEATURED PROJECTS
### ${fullNameInput.value ? 'Core Portfolio Development' : 'Project Title'}
${projectInput.value || 'Enter project description to update preview...'}`;

    previewArea.textContent = markdownTemplate;
    return markdownTemplate;
}

[fullNameInput, titleInput, emailInput, githubInput, skillsInput, projectInput, templateSelect].forEach(input => {
    input.addEventListener('input', updateMarkdownPreview);
});

updateMarkdownPreview();

// 3. Asynchronous Job Polling Handler
async function pollJobStatus(jobId) {
    const maxAttempts = 30; // Max 30 polls (30 seconds)
    let attempts = 0;

    const pollInterval = setInterval(async () => {
        attempts++;
        try {
            const response = await fetch(`/api/v1/vault/jobs/${jobId}`);
            const data = await response.json();

            if (data.status === 'processing') {
                statusText.textContent = "⚙️ Worker compiling Puppeteer HTML to PDF Buffer...";
                progressBar.style.width = "60%";
            } else if (data.status === 'completed' && data.result) {
                clearInterval(pollInterval);
                statusText.textContent = "✅ Snapshot Vault Sync Complete! Link expires in 15 mins.";
                progressBar.style.width = "100%";
                downloadLink.href = data.result.downloadUrl;
                downloadLink.classList.remove('hidden');
                generateBtn.disabled = false;
                generateBtn.textContent = "🚀 Dispatch Async Job & Vault PDF";
            } else if (data.status === 'failed') {
                clearInterval(pollInterval);
                statusText.textContent = `❌ Compilation Failed: ${data.error || 'Worker execution error'}`;
                progressBar.style.width = "0%";
                generateBtn.disabled = false;
                generateBtn.textContent = "🚀 Dispatch Async Job & Vault PDF";
            }

            if (attempts >= maxAttempts) {
                clearInterval(pollInterval);
                statusText.textContent = "⚠️ Timeout: Job compilation taking longer than expected.";
                generateBtn.disabled = false;
                generateBtn.textContent = "🚀 Dispatch Async Job & Vault PDF";
            }

        } catch (err) {
            console.error("Polling Error:", err);
        }
    }, 1000);
}

// 4. Generate PDF Dispatch Button Handler
generateBtn.addEventListener('click', async () => {
    const finalMarkdown = updateMarkdownPreview();

    resultContainer.classList.remove('hidden');
    downloadLink.classList.add('hidden');
    statusText.textContent = "⏳ Job Dispatched to Background Queue Engine...";
    progressBar.style.width = "20%";
    generateBtn.disabled = true;
    generateBtn.textContent = "Processing Queue...";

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
                    title: titleInput.value,
                    email: emailInput.value,
                    github: githubInput.value
                }
            })
        });

        const data = await response.json();

        if (data.success && data.jobId) {
            statusText.textContent = `📥 Job Queued (ID: ${data.jobId.slice(0, 10)}...). Waiting for worker...`;
            progressBar.style.width = "40%";
            // Start asynchronous status polling
            pollJobStatus(data.jobId);
        } else {
            statusText.textContent = `❌ Dispatch Failed: ${data.error || 'Unknown error'}`;
            generateBtn.disabled = false;
            generateBtn.textContent = "🚀 Dispatch Async Job & Vault PDF";
        }

    } catch (error) {
        console.error("Frontend Dispatch Error:", error);
        statusText.textContent = "❌ Network Error: Could not connect to the Vault API Gateway.";
        generateBtn.disabled = false;
        generateBtn.textContent = "🚀 Dispatch Async Job & Vault PDF";
    }
});