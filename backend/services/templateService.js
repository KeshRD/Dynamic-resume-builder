import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import handlebars from 'handlebars';
import { marked } from 'marked';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const templateCache = new Map();

/**
 * Loads and compiles a Handlebars template from the templates directory.
 * @param {string} templateName - 'executive' | 'modern' | 'minimalist'
 * @returns {handlebars.TemplateDelegate}
 */
function getCompiledTemplate(templateName = 'academic') {
  const normalizedName = templateName.toLowerCase();
  const validTemplates = ['academic', 'executive', 'modern', 'minimalist'];
  const finalName = validTemplates.includes(normalizedName) ? normalizedName : 'academic';

  if (templateCache.has(finalName)) {
    return templateCache.get(finalName);
  }

  const templatePath = path.join(__dirname, '../templates', `${finalName}.hbs`);
  
  let source = '';
  if (fs.existsSync(templatePath)) {
    source = fs.readFileSync(templatePath, 'utf8');
  } else {
    // Fallback default inline template
    source = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>{{{htmlContent}}}</body></html>`;
  }

  const compiled = handlebars.compile(source);
  templateCache.set(finalName, compiled);
  return compiled;
}

/**
 * Render Markdown & metadata into a full HTML page based on selected template.
 * @param {Object} options
 * @param {string} options.markdownContent - The raw markdown text
 * @param {string} [options.template='academic'] - Selected layout template
 * @param {Object} [options.metadata={}] - User metadata (fullName, title, email, github, location, phone)
 * @returns {Promise<string>} Rendered HTML string
 */
export async function renderResumeHtml({ markdownContent, template = 'academic', metadata = {} }) {
  const rawHtml = await marked.parse(markdownContent || '');
  const templateFn = getCompiledTemplate(template);

  return templateFn({
    htmlContent: rawHtml,
    fullName: metadata.fullName,
    title: metadata.title,
    email: metadata.email,
    github: metadata.github,
    location: metadata.location,
    phone: metadata.phone,
  });
}
