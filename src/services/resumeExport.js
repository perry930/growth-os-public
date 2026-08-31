/**
 * Resume Export — Word (.docx) export for ResumeVersion
 *
 * Read-only. No AI. No state mutation.
 */

import {
  Document, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Packer, PageBreak,
} from 'docx';

// ─── Filename Sanitization ──────────────────────────────────────────────────

function sanitizeFilename(text) {
  if (!text) return '';
  return text
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 50);
}

// ─── Build Document ─────────────────────────────────────────────────────────

function buildDocx(resumeVersion, resumeName, positionName) {
  // Normalize line endings
  const normalized = (resumeVersion.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  const children = [];

  // Build paragraphs from plain text lines
  for (const line of lines) {
    if (line.trim() === '') {
      // Preserve blank lines as empty paragraphs
      children.push(new Paragraph({ spacing: { after: 80 } }));
    } else {
      children.push(
        new Paragraph({
          spacing: { after: 120, line: 360 },
          children: [
            new TextRun({
              text: line,
              font: { name: 'Microsoft YaHei', hint: 'eastAsia' },
              size: 22, // 11pt
            }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });

  return doc;
}

// ─── Generate Filename ──────────────────────────────────────────────────────

function generateFilename(resume, resumeVersion, positionName) {
  const parts = [];

  if (resume?.name) {
    parts.push(sanitizeFilename(resume.name));
  }

  if (positionName) {
    parts.push(sanitizeFilename(positionName));
  }

  if (resumeVersion?.label) {
    parts.push(resumeVersion.label);
  }

  const base = parts.join('_') || '简历';
  return `${base}.docx`;
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Export a ResumeVersion to .docx and trigger browser download.
 *
 * @param {object} params
 * @param {object} params.resume - Resume entity
 * @param {object} params.resumeVersion - ResumeVersion to export
 * @param {string} [params.positionName] - Position name for filename
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function exportResumeVersionToDocx({ resume, resumeVersion, positionName }) {
  // Validate input
  if (!resumeVersion) {
    return { success: false, error: '未指定简历版本' };
  }

  const content = resumeVersion.content || '';
  if (!content.trim()) {
    return { success: false, error: '简历内容为空，无法导出' };
  }

  try {
    // Build document
    const doc = buildDocx(resumeVersion, resume?.name, positionName);

    // Generate browser Blob
    const blob = await Packer.toBlob(doc);

    // Trigger download
    const url = URL.createObjectURL(blob);
    const filename = generateFilename(resume, resumeVersion, positionName);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return { success: true };
  } catch (err) {
    return { success: false, error: `导出失败: ${err.message}` };
  }
}
