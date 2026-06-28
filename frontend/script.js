// 1. HTML එකේ තියෙන Inputs සහ Elements ටික JS එකට අල්ලගන්නවා (DOM Selection)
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
const downloadLink = document.getElementById('downloadLink');

// Backend URL එක (Local හින්දා localhost:7860)
const BACKEND_URL = 'http://localhost:7860/api/v1/vault/generate-pdf';

// 2. යූසර් Inputs පුරවද්දී, ඒ දත්ත වලින් ලස්සන Markdown එකක් හදන Function එක
function updateMarkdownPreview() {
    // කොමා වලින් වෙන් කරපු ස්කිල්ස් ටික බුලට් පොයින්ට්ස් වලට හැරවීම
    const skillsArray = skillsInput.value.split(',').map(s => s.trim()).filter(s => s !== "");
    let skillsMarkdown = "";
    skillsArray.forEach(skill => {
        skillsMarkdown += `- **${skill}**\n`;
    });

    // සම්පූර්ණ Markdown ස්ට්‍රින් එක එකලස් කිරීම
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

    // දකුණු පැත්තේ තියෙන රතු/කොළ Preview Area එකට මේ Markdown එක ඇතුල් කිරීම
    previewArea.textContent = markdownTemplate;
    return markdownTemplate;
}

// 3. යූසර් ටයිප් කරන හැම තත්පරේම Preview එක අප්ඩේට් වෙන්න Event Listeners දානවා
[fullNameInput, titleInput, emailInput, githubInput, skillsInput, projectInput].forEach(input => {
    input.addEventListener('input', updateMarkdownPreview);
});

// මුල්ම වතාවට පේජ් එක ලෝඩ් වෙද්දීම හිස් ටෙම්ප්ලේට් එක පෙන්වන්න
updateMarkdownPreview();

// 4. "Generate PDF" බොත්තම ඔබපු ගමන් ක්‍රියාත්මක වෙන මැජික් එක
generateBtn.addEventListener('click', async () => {
    const finalMarkdown = updateMarkdownPreview();

    // UI එක අප්ඩේට් කරනවා වැඩේ පටන් ගත්තා කියලා පෙන්වන්න
    resultContainer.classList.remove('hidden');
    downloadLink.classList.add('hidden');
    statusText.textContent = "⏳ Triggering Puppeteer & rendering PDF structure...";
    generateBtn.disabled = true;
    generateBtn.textContent = "Processing...";

    try {
        // 5. Fetch API එක හරහා Backend එකට JSON Request එකක් යැවීම
        // කලින් Postman එකෙන් කරපු වැඩේමයි දැන් JS වලින් කරන්නේ!
        statusText.textContent = "☁️ Archiving generated asset inside Cloud Supabase Vault...";
        
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                markdownContent: finalMarkdown
            })
        });

        const data = await response.json();

        if (data.success) {
            // 6. සාර්ථක නම් Supabase Signed URL එක ඩවුන්ලෝඩ් බොත්තමට දෙනවා
            statusText.textContent = "✅ Snapshot Vault Sync Complete! Link expires in 15 mins.";
            downloadLink.href = data.downloadUrl;
            downloadLink.classList.remove('hidden');
        } else {
            statusText.textContent = `❌ Compilation Failed: ${data.error || 'Unknown error'}`;
        }

    } catch (error) {
        console.error("Frontend Fetch Error:", error);
        statusText.textContent = "❌ Network Error: Could not connect to the Vault Backend.";
    } finally {
        // බොත්තම ආයේ ඔබන්න පුළුවන් තත්ත්වයට පත් කිරීම
        generateBtn.disabled = false;
        generateBtn.textContent = "🚀 Generate & Vault PDF Snapshot";
    }
});