/**
 * AI Client — Server-side AI transport
 *
 * Phase 0 / P0-U1: requestAI() calls the Vercel server function
 * at /api/ai/daily-summary. Browser never holds or sees the
 * DeepSeek API key.
 */

/**
 * requestAI — Server-side AI transport (Phase 0 / P0-U1)
 *
 * Calls the Vercel server function at /api/ai/daily-summary.
 * Browser never holds or sees the DeepSeek API key.
 *
 * @param {string} task - Task type (allowlist: 'daily-summary')
 * @param {object} payload - Task payload { date, inputData }
 * @returns {Promise<string>} AI-generated text
 */
const AI_SERVER_URL = '/api/ai/daily-summary';

export const requestAI = async (task, payload) => {
  const res = await fetch('/api/ai/daily-summary', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  });

  const data = await res.json();

  if (!res.ok || !data.success) {
    const errMsg = data.error?.message || `AI 请求失败: ${res.status}`;
    throw new Error(errMsg);
  }

  return data.text;
};

/**
 * requestFeature2A — Feature 2A AI transport
 *
 * Calls the Vercel server function at /api/ai/resume-analysis.
 * Supports: 'job-analysis' (W1)
 *
 * @param {string} task - Task type (allowlist: 'job-analysis')
 * @param {object} payload - Task payload
 * @returns {Promise<object>} AI result object
 */
export const requestFeature2A = async (task, payload) => {
  const res = await fetch('/api/ai/resume-analysis', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  });

  const data = await res.json();

  if (!res.ok || !data.success) {
    const errMsg = data.error?.message || `AI 请求失败: ${res.status}`;
    throw new Error(errMsg);
  }

  return data;
};

