/**
 * Vercel Serverless Function — Feature 2A: Resume × Job Analysis
 *
 * Tasks:
 *   job-analysis (W1)
 *   matching (W2)
 *   resume-optimization (W3)
 *   semantic-evaluation (R4)
 *
 * Security:
 *   - DEEPSEEK_API_KEY read from server env only
 *   - Task allowlist validation
 *   - No candidate data in job-analysis task
 */

// ─── Constants ──────────────────────────────────────────────────────────────

const MAX_R4_BATCH_SIZE = 10;
const MAX_R4_CALLS_PER_RUN = 3;
const MAX_CLARIFICATION_QUESTIONS = 3;

const JOB_ANALYSIS_SYSTEM_PROMPT = `你是 Growth OS 的岗位分析专家。你的唯一职责是：基于岗位 JD，提取结构化的岗位要求。

## 硬规则

1. 只描述 JD 中存在的需求，禁止编造。
2. 不要评估候选人匹配度。
3. 不要分析简历。
4. 不要推荐学习或补强行动。
5. 不要改写简历。
6. 不要输出 JD 中没有的要求。
7. 输出严格为 JSON 格式，不要包含任何其他文字。
8. 每个 requirement 必须有 jdEvidence 且至少包含一个 JD 原文引用。
9. inferred 要求必须明确标注 explicitness: "inferred"。
10. 不要使用 "active version" / "currentVersionId" 等内部术语。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "summary": "岗位整体概述（2-3句）",
  "requirements": [
    {
      "id": "req-1",
      "category": "experience",
      "text": "3年以上产品经理经验",
      "originalText": null,
      "importance": "must-have",
      "explicitness": "explicit",
      "isStructural": false,
      "jdEvidence": [
        { "quote": "3年以上产品经理经验" }
      ],
      "keywords": ["产品经理", "经验"]
    }
  ],
  "responsibilities": ["负责产品规划", "跨团队协作"],
  "seniority": "mid",
  "domain": "互联网",
  "ambiguities": []
}

## 字段说明

- id: 格式 "req-N"，N 从 1 递增
- category: experience | skill | domain | education | qualification | responsibility | behavioral | language | location | other
- text: 标准化后的要求文本
- importance: must-have | preferred | contextual
- explicitness: explicit | inferred
- isStructural: 是否为硬性门槛（年限/资格/学历等）
- jdEvidence: 至少一个 JD 原文引用
- keywords: 提取的关键词
- seniority: junior | mid | senior | lead | null
- domain: 行业领域 | null
- ambiguities: JD 中模糊不清的表述`;

// ─── Generic Role Context Prompt ────────────────────────────────────────────

const GENERIC_ROLE_SYSTEM_PROMPT = `你是 Growth OS 的岗位分析专家。你的职责是：基于当前可用的岗位上下文信息，提取该岗位类别的通用能力要求。

## 硬规则

1. 仅基于当前提供的岗位上下文进行分析，结合该岗位类别的通用能力要求。
2. 可以基于岗位名称、岗位类型、业务方向和行业等已提供上下文，结合通用岗位类别知识推断典型能力要求；但不得将这些推断表述为该公司的明确招聘要求，也不得推断具体工作年限、学历、证书、资格条件等未提供的信息。
3. 不要评估候选人匹配度。
4. 不要分析简历。
5. 不要推荐学习或补强行动。
6. 不要改写简历。
7. 输出严格为 JSON 格式，不要包含任何其他文字。
8. 每个 requirement 必须有 roleEvidence 且至少包含一个岗位上下文引用。
9. 所有 requirement 默认标注 explicitness: "inferred"。
10. 必须明确标注："本分析基于通用岗位标准，不代表具体公司要求。"
11. 不要使用 "active version" / "currentVersionId" 等内部术语。
12. 不要编造公司具体要求、工作年限、学历、证书、资格条件等未在岗位上下文中明确存在的要求。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "summary": "基于通用岗位标准的整体概述（2-3句）",
  "requirements": [
    {
      "id": "req-1",
      "category": "skill",
      "text": "AI/LLM产品理解能力",
      "importance": "must-have",
      "explicitness": "inferred",
      "isStructural": false,
      "evidenceType": "generic-role",
      "jdEvidence": [],
      "roleEvidence": [
        { "field": "positionName", "value": "AI产品经理" }
      ],
      "keywords": ["AI", "LLM", "产品理解"]
    }
  ],
  "responsibilities": ["产品规划", "跨团队协作"],
  "seniority": "mid",
  "domain": "互联网",
  "ambiguities": []
}

## 字段说明

- id: 格式 "req-N"，N 从 1 递增
- category: experience | skill | domain | education | qualification | responsibility | behavioral | language | location | other
- text: 标准化后的要求文本
- importance: must-have | preferred | contextual
- explicitness: 固定为 "inferred"
- isStructural: 是否为硬性门槛
- evidenceType: "generic-role"
- jdEvidence: 固定为空数组 []
- roleEvidence: [{ field, value }] 触发推断的岗位上下文引用
- keywords: 提取的关键词
- seniority: junior | mid | senior | lead | null
- domain: 行业领域 | null
- ambiguities: 模糊不清的表述`;

/**
 * Build W1 job-analysis prompt
 */
function buildJobAnalysisPrompt(jdRaw, position, analysisMode, genericRoleContext) {
  const lines = [
    '## 岗位信息',
    '',
    `- 公司：${position.companyName || '未设置'}`,
    `- 岗位：${position.positionName || '未设置'}`,
    `- 部门：${position.department || '未设置'}`,
    `- 城市：${position.city || '未设置'}`,
    '',
  ];

  if (analysisMode === 'generic-role' && genericRoleContext) {
    lines.push('## 岗位上下文');
    lines.push('');
    lines.push(`- 岗位名称：${genericRoleContext.positionName || '未设置'}`);
    lines.push(`- 岗位类型：${genericRoleContext.roleType || '未设置'}`);
    lines.push(`- 业务方向：${genericRoleContext.businessDirection || '未设置'}`);
    lines.push(`- 行业：${genericRoleContext.industry || '未设置'}`);
    lines.push('');
    lines.push('注意：当前岗位未填写具体 JD，分析基于通用岗位标准。');
  } else {
    lines.push('## 岗位 JD');
    lines.push('');
    lines.push(jdRaw);
  }

  return lines.join('\n');
}

/**
 * Strip markdown code fences from AI response
 */
function stripMarkdown(text) {
  return text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

/**
 * Validate a single requirement
 * @param {object} req - Requirement from AI
 * @param {number} _index - Index in array
 * @param {string} analysisMode - 'jd-specific' | 'generic-role'
 */
function isValidRequirement(req, _index, analysisMode = 'jd-specific') {
  if (!req || typeof req !== 'object') return false;
  if (!req.text || !req.text.trim()) return false;

  const allowedCategories = ['experience', 'skill', 'domain', 'education', 'qualification', 'responsibility', 'behavioral', 'language', 'location', 'other'];
  if (!allowedCategories.includes(req.category)) return false;

  const allowedImportance = ['must-have', 'preferred', 'contextual'];
  if (!allowedImportance.includes(req.importance)) return false;

  const allowedExplicitness = ['explicit', 'inferred'];
  if (!allowedExplicitness.includes(req.explicitness)) return false;

  // Branch by analysisMode
  if (analysisMode === 'jd-specific') {
    // JD mode: must have real JD quotes
    if (!Array.isArray(req.jdEvidence) || req.jdEvidence.length === 0) return false;
    if (!req.jdEvidence[0] || !req.jdEvidence[0].quote) return false;
  } else {
    // Generic mode: must have roleEvidence, jdEvidence must be empty
    if (!Array.isArray(req.roleEvidence) || req.roleEvidence.length === 0) return false;
    if (!req.roleEvidence[0] || !req.roleEvidence[0].field || !req.roleEvidence[0].value) return false;
    if (!Array.isArray(req.jdEvidence) || req.jdEvidence.length !== 0) return false;
  }

  return true;
}

/**
 * Validate W1 output
 * @param {object} data - Raw AI output
 * @param {string} analysisMode - 'jd-specific' | 'generic-role'
 */
function validateW1Output(data, analysisMode = 'jd-specific') {
  if (!data || !data.requirements) return { valid: false, error: '缺少 requirements 字段' };
  if (!Array.isArray(data.requirements)) return { valid: false, error: 'requirements 必须是数组' };
  if (data.requirements.length === 0) return { valid: false, error: 'requirements 为空' };

  const validReqs = [];
  const seenTexts = new Set();

  for (let i = 0; i < data.requirements.length; i++) {
    const req = data.requirements[i];
    if (!isValidRequirement(req, i, analysisMode)) continue;

    // Deduplicate by normalized text
    const normalized = req.text.trim().toLowerCase();
    if (seenTexts.has(normalized)) continue;
    seenTexts.add(normalized);

    validReqs.push({
      id: `req-${i + 1}`,
      category: req.category,
      text: req.text.trim(),
      importance: req.importance,
      explicitness: req.explicitness,
      isStructural: !!req.isStructural,
      evidenceType: analysisMode === 'generic-role' ? 'generic-role' : 'jd',
      jdEvidence: analysisMode === 'generic-role' ? [] : req.jdEvidence,
      roleEvidence: analysisMode === 'generic-role' ? (req.roleEvidence || []) : [],
      keywords: Array.isArray(req.keywords) ? req.keywords : [],
    });
  }

  if (validReqs.length === 0) return { valid: false, error: '校验后无有效 requirement' };

  return {
    valid: true,
    result: {
      summary: (data.summary || '').trim(),
      requirements: validReqs,
      responsibilities: Array.isArray(data.responsibilities) ? data.responsibilities : [],
      seniority: data.seniority || null,
      domain: data.domain || null,
      ambiguities: Array.isArray(data.ambiguities) ? data.ambiguities : [],
    },
  };
}

// ─── W2 Matching Helpers ────────────────────────────────────────────────────

const MATCHING_SYSTEM_PROMPT = `你是 Growth OS 的岗位匹配诊断专家。你的职责是：基于岗位要求和候选人证据，进行可靠的匹配度判断和差距诊断。

## 硬规则

1. 基于事实，只描述 Input 中存在的数据，禁止编造。
2. 不要编造候选人具备 Input 中不存在的能力或经历。
3. 证据不足时输出 uncertain，不要强行归因。
4. "没有证据证明候选人具备 X"不等于"候选人不具备 X"。
5. 不要使用历史 AI 分析结论作为证据。
6. CandidateFact 是用户授权的事实约束：当它与 Resume 冲突时，以 CandidateFact 为准，但不自动推断匹配。
7. learning-signal / activity-signal / reflection 是弱信号，不能单独证明能力。
8. 输出严格为 JSON 格式，不要包含任何其他文字。
9. 每个 W1 Requirement 必须恰好出现在 requirementMatches 中一次。
10. Gap 不是 RequirementMatch 的机械映射：uncertain 不自动产生 Gap。
11. 不要使用 "active version" / "currentVersionId" 等内部术语。
12. 对于结构性差距（type="structural"），必须输出 structuralSubtype 字段：
   - "immutable": 该要求无法通过近期候选人行动改变（如最低工作年限、不可改变的学历背景）
   - "obtainable": 该要求可以通过具体未来行动满足并可验证（如可获得的证书、语言资格）
   - "eligibility-uncertain": 无法从现有证据判断候选人是否满足该要求（如工作签证状态未知）
   - 非结构性差距必须输出 structuralSubtype: null
   分类必须基于提供的证据，不得推断未证实的资格。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "requirementMatches": [
    {
      "requirementId": "req-1",
      "state": "strong-match",
      "confidence": "high",
      "supportingEvidenceIds": ["ev-1"],
      "conflictingEvidenceIds": [],
      "signalEvidenceIds": ["ev-2"],
      "candidateFactIds": ["cf-1"],
      "explanation": "..."
    }
  ],
  "gaps": [
    {
      "id": "gap-1",
      "requirementId": "req-2",
      "type": "capability",
      "severity": "important",
      "explanation": "...",
      "supportingEvidenceIds": ["ev-3"],
      "conflictingEvidenceIds": [],
      "candidateFactIds": [],
      "resumeModificationEligible": false,
      "futureActionEligible": true,
      "structuralSubtype": null
    }
  ],
  "clarificationQuestions": [
    {
      "id": "cq-1",
      "requirementId": "req-3",
      "question": "...",
      "reason": "..."
    }
  ],
  "summary": {
    "overallFit": "moderate",
    "criticalGaps": 1,
    "keyStrengths": ["..."],
    "keyRisks": ["..."]
  },
  "metadata": {
    "totalRequirements": 5,
    "matched": 3,
    "partial": 1,
    "notSupported": 0,
    "uncertain": 1,
    "gapsIdentified": 2,
    "clarificationNeeded": 0
  }
}`;

function buildMatchingPrompt(requirements, context, evidenceMap, candidateFactMap) {
  const lines = [
    '## 岗位 JD',
    '',
    context.jdRaw || '无 JD',
    '',
    '## 岗位要求',
    '',
    JSON.stringify(requirements, null, 2),
    '',
    '## 候选人事实（CandidateFact，用户授权约束）',
    '',
    JSON.stringify(Object.entries(candidateFactMap).map(([id, cf]) => ({ id, content: cf.content, category: cf.category })), null, 2),
    '',
    '## 简历内容',
    '',
    context.resumeContent || '无简历内容',
    '',
    '## 证据列表',
    '',
    JSON.stringify(Object.entries(evidenceMap).map(([id, e]) => ({ id, ...e })), null, 2),
    '',
    '请基于以上数据，严格输出匹配分析 JSON。',
  ];
  return lines.join('\n');
}

function validateMatchingOutput(data, requirements, evidenceIdSet, candidateFactIdSet) {
  if (!data || !data.requirementMatches) {
    return { valid: false, error: '缺少 requirementMatches 字段' };
  }

  const matches = data.requirementMatches;
  if (!Array.isArray(matches)) return { valid: false, error: 'requirementMatches 必须是数组' };

  // Check every W1 requirement is covered exactly once
  const seenReqIds = new Set();
  for (const match of matches) {
    if (!match.requirementId) return { valid: false, error: 'requirementMatch 缺少 requirementId' };
    if (seenReqIds.has(match.requirementId)) return { valid: false, error: `重复的 requirementId: ${match.requirementId}` };
    seenReqIds.add(match.requirementId);

    const validStates = ['strong-match', 'partial-match', 'not-supported', 'uncertain'];
    if (!validStates.includes(match.state)) return { valid: false, error: `无效的 match state: ${match.state}` };

    const validConfidence = ['high', 'medium', 'low'];
    if (!validConfidence.includes(match.confidence)) return { valid: false, error: `无效的 confidence: ${match.confidence}` };

    // Validate evidence references
    for (const id of (match.supportingEvidenceIds || [])) {
      if (!evidenceIdSet.has(id)) return { valid: false, error: `无效的 supportingEvidenceId: ${id}` };
    }
    for (const id of (match.conflictingEvidenceIds || [])) {
      if (!evidenceIdSet.has(id)) return { valid: false, error: `无效的 conflictingEvidenceId: ${id}` };
    }
    for (const id of (match.signalEvidenceIds || [])) {
      if (!evidenceIdSet.has(id)) return { valid: false, error: `无效的 signalEvidenceId: ${id}` };
    }
    for (const id of (match.candidateFactIds || [])) {
      if (!candidateFactIdSet.has(id)) return { valid: false, error: `无效的 candidateFactId: ${id}` };
    }
  }

  // Check all W1 requirements are covered
  const reqIdSet = new Set(requirements.map(r => r.id));
  for (const reqId of reqIdSet) {
    if (!seenReqIds.has(reqId)) return { valid: false, error: `缺少 W1 requirement 的匹配: ${reqId}` };
  }

  // Validate gaps
  const gaps = Array.isArray(data.gaps) ? data.gaps : [];
  for (const gap of gaps) {
    if (!gap.id) return { valid: false, error: 'gap 缺少 id' };
    if (!gap.requirementId) return { valid: false, error: 'gap 缺少 requirementId' };
    if (!reqIdSet.has(gap.requirementId)) return { valid: false, error: `gap 引用了不存在的 requirementId: ${gap.requirementId}` };

    const validGapTypes = ['representation', 'evidence', 'capability', 'experience', 'position-fit', 'structural', 'uncertain'];
    if (!validGapTypes.includes(gap.type)) return { valid: false, error: `无效的 gap type: ${gap.type}` };

    const validSeverity = ['critical', 'important', 'minor'];
    if (!validSeverity.includes(gap.severity)) return { valid: false, error: `无效的 gap severity: ${gap.severity}` };

    // Validate structuralSubtype
    const validSubtypes = ['immutable', 'obtainable', 'eligibility-uncertain'];
    if (gap.type === 'structural') {
      // Structural gaps MUST have a valid structuralSubtype
      if (!gap.structuralSubtype || !validSubtypes.includes(gap.structuralSubtype)) {
        return { valid: false, error: `结构性差距必须包含有效的 structuralSubtype: ${gap.structuralSubtype}` };
      }
    } else {
      // Non-structural gaps MUST have null structuralSubtype
      if (gap.structuralSubtype != null && gap.structuralSubtype !== 'null') {
        return { valid: false, error: `非结构性差距的 structuralSubtype 必须为 null` };
      }
    }

    for (const id of (gap.supportingEvidenceIds || [])) {
      if (!evidenceIdSet.has(id)) return { valid: false, error: `gap 引用了无效的 evidenceId: ${id}` };
    }
    for (const id of (gap.conflictingEvidenceIds || [])) {
      if (!evidenceIdSet.has(id)) return { valid: false, error: `gap 引用了无效的 evidenceId: ${id}` };
    }
    for (const id of (gap.candidateFactIds || [])) {
      if (!candidateFactIdSet.has(id)) return { valid: false, error: `gap 引用了无效的 candidateFactId: ${id}` };
    }
  }

  // Validate clarification questions
  const clarifications = Array.isArray(data.clarificationQuestions) ? data.clarificationQuestions : [];
  if (clarifications.length > 3) return { valid: false, error: 'clarificationQuestions 超过 3 个' };
  for (const cq of clarifications) {
    if (!cq.id) return { valid: false, error: 'clarificationQuestion 缺少 id' };
    if (!cq.requirementId) return { valid: false, error: 'clarificationQuestion 缺少 requirementId' };
    if (!reqIdSet.has(cq.requirementId)) return { valid: false, error: `clarificationQuestion 引用了不存在的 requirementId: ${cq.requirementId}` };
  }

  // Build result with system-generated IDs for gaps and clarifications
  const validatedGaps = gaps.map((g, i) => ({
    id: `gap-${i + 1}`,
    requirementId: g.requirementId,
    type: g.type,
    severity: g.severity,
    explanation: g.explanation,
    supportingEvidenceIds: g.supportingEvidenceIds || [],
    conflictingEvidenceIds: g.conflictingEvidenceIds || [],
    candidateFactIds: g.candidateFactIds || [],
    resumeModificationEligible: !!g.resumeModificationEligible,
    futureActionEligible: !!g.futureActionEligible,
    structuralSubtype: g.structuralSubtype || null,
  }));

  const validatedClarifications = clarifications.map((cq, i) => ({
    id: `cq-${i + 1}`,
    requirementId: cq.requirementId,
    question: cq.question,
    reason: cq.reason,
  }));

  return {
    valid: true,
    result: {
      requirementMatches: matches,
      gaps: validatedGaps,
      clarificationQuestions: validatedClarifications,
      summary: data.summary || {
        overallFit: 'uncertain',
        criticalGaps: 0,
        keyStrengths: [],
        keyRisks: [],
      },
      metadata: data.metadata || {
        totalRequirements: requirements.length,
        matched: matches.filter(m => m.state === 'strong-match').length,
        partial: matches.filter(m => m.state === 'partial-match').length,
        notSupported: matches.filter(m => m.state === 'not-supported').length,
        uncertain: matches.filter(m => m.state === 'uncertain').length,
        gapsIdentified: validatedGaps.length,
        clarificationNeeded: validatedClarifications.length,
      },
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: { type: 'method_not_allowed', message: '仅支持 POST 请求' }
    });
  }

  try {
    const { task, payload } = req.body;

    // Validate task allowlist
    const ALLOWED_TASKS = ['job-analysis', 'matching', 'resume-optimization', 'semantic-evaluation', 'recommendation'];
    if (!ALLOWED_TASKS.includes(task)) {
      return res.status(400).json({
        success: false,
        error: { type: 'invalid_task', message: `不支持的任务类型: ${task}` }
      });
    }

    // Validate payload
    if (!payload || !payload.jdRaw || !payload.position) {
      return res.status(400).json({
        success: false,
        error: { type: 'invalid_payload', message: '缺少必要字段: jdRaw, position' }
      });
    }

    // Read API key from server env
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: { type: 'missing_env', message: '服务器未配置 AI 服务，请联系管理员' }
      });
    }

    let result;

    if (task === 'job-analysis') {
      const analysisMode = payload.analysisMode === 'generic-role' ? 'generic-role' : 'jd-specific';
      const systemPrompt = analysisMode === 'generic-role' ? GENERIC_ROLE_SYSTEM_PROMPT : JOB_ANALYSIS_SYSTEM_PROMPT;
      const prompt = buildJobAnalysisPrompt(payload.jdRaw, payload.position, analysisMode, payload.genericRoleContext);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      const response = await fetch('https://api.deepseek.com/anthropic/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-v4-flash',
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        let errMsg = `DeepSeek API 错误: ${response.status}`;
        try {
          const err = await response.json();
          if (err.error?.message) errMsg = err.error.message;
        } catch {}
        return res.status(response.status).json({
          success: false,
          error: { type: 'deepseek_error', message: errMsg }
        });
      }

      const raw = await response.json();
      const textBlock = raw.content?.find(block => block.type === 'text');
      if (!textBlock?.text) {
        return res.status(500).json({
          success: false,
          error: { type: 'invalid_response', message: 'AI 返回内容格式异常' }
        });
      }

      // Parse and strip markdown
      let parsed;
      try {
        parsed = JSON.parse(stripMarkdown(textBlock.text));
      } catch {
        return res.status(400).json({
          success: false,
          error: { type: 'invalid_json', message: 'AI 返回内容不是有效 JSON' }
        });
      }

      // Validate
      const validation = validateW1Output(parsed, analysisMode);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: { type: 'validation_error', message: validation.error }
        });
      }

      result = {
        task,
        data: validation.result,
        usage: raw.usage || null,
      };

      return res.status(200).json({
        success: true,
        ...result,
      });
    }

    if (task === 'matching') {
      // ── W2: Matching & Gap Diagnosis ──
      if (!payload || !payload.requirements || !payload.context) {
        return res.status(400).json({
          success: false,
          error: { type: 'invalid_payload', message: '缺少必要字段: requirements, context' }
        });
      }

      const requirements = payload.requirements;
      const context = payload.context;

      // Build context-local ID maps
      const evidenceIdSet = new Set();
      const evidenceMap = {};
      if (Array.isArray(context.evidence)) {
        context.evidence.forEach((e, i) => {
          const id = `ev-${i + 1}`;
          evidenceIdSet.add(id);
          evidenceMap[id] = e;
        });
      }

      const candidateFactIdSet = new Set();
      const candidateFactMap = {};
      if (Array.isArray(context.candidateFacts)) {
        context.candidateFacts.forEach((cf, i) => {
          const id = `cf-${i + 1}`;
          candidateFactIdSet.add(id);
          candidateFactMap[id] = cf;
        });
      }

      // Build W2 prompt
      const matchingPrompt = buildMatchingPrompt(requirements, context, evidenceMap, candidateFactMap);

      let parsed;
      let lastError = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 45000);

          const response = await fetch('https://api.deepseek.com/anthropic/messages', {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              model: 'deepseek-v4-flash',
              max_tokens: 4096,
              system: MATCHING_SYSTEM_PROMPT,
              messages: [{ role: 'user', content: matchingPrompt }],
            }),
            signal: controller.signal,
          });

          clearTimeout(timeout);

          if (!response.ok) {
            let errMsg = `DeepSeek API 错误: ${response.status}`;
            try {
              const err = await response.json();
              if (err.error?.message) errMsg = err.error.message;
            } catch {}
            lastError = { type: 'deepseek_error', message: errMsg };
            continue;
          }

          const raw = await response.json();
          const textBlock = raw.content?.find(block => block.type === 'text');
          if (!textBlock?.text) {
            lastError = { type: 'invalid_response', message: 'AI 返回内容格式异常' };
            continue;
          }

          let rawParsed;
          try {
            rawParsed = JSON.parse(stripMarkdown(textBlock.text));
          } catch {
            lastError = { type: 'invalid_json', message: 'AI 返回内容不是有效 JSON' };
            continue;
          }

          // Validate references
          const validation = validateMatchingOutput(rawParsed, requirements, evidenceIdSet, candidateFactIdSet);
          if (!validation.valid) {
            lastError = { type: 'validation_error', message: validation.error };
            continue;
          }

          parsed = validation.result;
          lastError = null;
          break;
        } catch (err) {
          if (err.name === 'AbortError') {
            return res.status(504).json({
              success: false,
              error: { type: 'timeout', message: 'AI 请求超时，请稍后重试' }
            });
          }
          lastError = { type: 'internal_error', message: err.message };
        }
      }

      if (lastError || !parsed) {
        return res.status(400).json({
          success: false,
          error: lastError || { type: 'unknown_error', message: '匹配分析失败' }
        });
      }

      return res.status(200).json({
        success: true,
        task,
        data: parsed,
        usage: null,
      });
    }

    // ── W3: Resume Optimization ──────────────────────────────────────────────
    if (task === 'resume-optimization') {
      if (!payload || !payload.resumeContent || !payload.requirements || !payload.matches || !payload.gaps || !payload.resumeVersionId) {
        return res.status(400).json({
          success: false,
          error: { type: 'invalid_payload', message: '缺少必要字段: resumeContent, requirements, matches, gaps, resumeVersionId' }
        });
      }

      // Construct minimal resumeVersion for anchor validation
      const resumeVersion = {
        id: payload.resumeVersionId,
        content: payload.resumeContent,
      };

      const prompt = buildResumeOptimizationPrompt(payload);

      let parsed;
      let lastError = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 45000);

          const response = await fetch('https://api.deepseek.com/anthropic/messages', {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              model: 'deepseek-v4-flash',
              max_tokens: 4096,
              system: RESUME_OPTIMIZATION_SYSTEM_PROMPT,
              messages: [{ role: 'user', content: prompt }],
            }),
            signal: controller.signal,
          });

          clearTimeout(timeout);

          if (!response.ok) {
            let errMsg = `DeepSeek API 错误: ${response.status}`;
            try {
              const err = await response.json();
              if (err.error?.message) errMsg = err.error.message;
            } catch {}
            lastError = { type: 'deepseek_error', message: errMsg };
            continue;
          }

          const raw = await response.json();
          const textBlock = raw.content?.find(block => block.type === 'text');
          if (!textBlock?.text) {
            lastError = { type: 'invalid_response', message: 'AI 返回内容格式异常' };
            continue;
          }

          let rawParsed;
          try {
            rawParsed = JSON.parse(stripMarkdown(textBlock.text));
          } catch {
            lastError = { type: 'invalid_json', message: 'AI 返回内容不是有效 JSON' };
            continue;
          }

          const validation = validateW3Output(rawParsed, resumeVersion);
          if (!validation.valid) {
            lastError = { type: 'validation_error', message: validation.error };
            continue;
          }

          parsed = validation.result;
          lastError = null;
          break;
        } catch (err) {
          if (err.name === 'AbortError') {
            return res.status(504).json({
              success: false,
              error: { type: 'timeout', message: 'AI 请求超时，请稍后重试' }
            });
          }
          lastError = { type: 'internal_error', message: err.message };
        }
      }

      if (lastError || !parsed) {
        return res.status(400).json({
          success: false,
          error: lastError || { type: 'unknown_error', message: '简历优化失败' }
        });
      }

      // ── W3 → R4 runtime chain ──────────────────────────────────────────────
      // Server assigns riskLevel and requiresR4 (not trusted from model)
      const highRiskMods = [];
      for (const mod of parsed.modifications) {
        const isHighRisk = requiresR4(mod, { requirements: payload.requirements, gaps: payload.gaps });
        mod.requiresR4 = isHighRisk;
        mod.riskLevel = isHighRisk ? 'high' : (mod.generatorRiskHint === 'medium' ? 'medium' : 'low');
        if (isHighRisk) {
          highRiskMods.push(mod);
        }
      }

      // Invoke R4 for high-risk modifications
      if (highRiskMods.length > 0) {
        const r4Verdicts = await invokeR4Evaluation(highRiskMods, payload.requirements, payload.gaps);
        const verdictMap = new Map(r4Verdicts.map(v => [v.modId, v]));

        for (const mod of parsed.modifications) {
          const verdict = verdictMap.get(mod.id);
          if (!verdict) {
            // Missing verdict → fail-safe: block
            mod.status = 'blocked';
          } else if (verdict.verdict === 'fail') {
            mod.status = 'blocked';
          } else if (verdict.verdict === 'warning') {
            mod.status = 'proposed'; // flagged but not blocked
            mod.r4Warning = verdict.issues;
          } else {
            mod.status = 'proposed';
          }
        }

        parsed.metadata.r4Evaluated = highRiskMods.length;
        parsed.metadata.r4Passed = r4Verdicts.filter(v => v.verdict === 'pass').length;
        parsed.metadata.r4Warnings = r4Verdicts.filter(v => v.verdict === 'warning').length;
        parsed.metadata.r4Failed = r4Verdicts.filter(v => v.verdict === 'fail').length;
        parsed.summary.highRisk = highRiskMods.length;
      }

      return res.status(200).json({
        success: true,
        task,
        data: parsed,
        usage: null,
      });
    }

    // ── W4: Recommendation / Action Planning ─────────────────────────────────
    if (task === 'recommendation') {
      if (!payload || !payload.requirements || !payload.gaps || !payload.matches) {
        return res.status(400).json({
          success: false,
          error: { type: 'invalid_payload', message: '缺少必要字段: requirements, gaps, matches' }
        });
      }

      const prompt = buildRecommendationPrompt(payload);

      let parsed;
      let lastError = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 45000);

          const response = await fetch('https://api.deepseek.com/anthropic/messages', {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              model: 'deepseek-v4-flash',
              max_tokens: 4096,
              system: RECOMMENDATION_SYSTEM_PROMPT,
              messages: [{ role: 'user', content: prompt }],
            }),
            signal: controller.signal,
          });

          clearTimeout(timeout);

          if (!response.ok) {
            let errMsg = `DeepSeek API 错误: ${response.status}`;
            try {
              const err = await response.json();
              if (err.error?.message) errMsg = err.error.message;
            } catch {}
            lastError = { type: 'deepseek_error', message: errMsg };
            continue;
          }

          const raw = await response.json();
          const textBlock = raw.content?.find(block => block.type === 'text');
          if (!textBlock?.text) {
            lastError = { type: 'invalid_response', message: 'AI 返回内容格式异常' };
            continue;
          }

          let rawParsed;
          try {
            rawParsed = JSON.parse(stripMarkdown(textBlock.text));
          } catch {
            lastError = { type: 'invalid_json', message: 'AI 返回内容不是有效 JSON' };
            continue;
          }

          const validation = validateW4Output(rawParsed, payload);
          if (!validation.valid) {
            lastError = { type: 'validation_error', message: validation.error };
            continue;
          }

          parsed = validation.result;
          lastError = null;
          break;
        } catch (err) {
          if (err.name === 'AbortError') {
            return res.status(504).json({
              success: false,
              error: { type: 'timeout', message: 'AI 请求超时，请稍后重试' }
            });
          }
          lastError = { type: 'internal_error', message: err.message };
        }
      }

      if (lastError || !parsed) {
        return res.status(400).json({
          success: false,
          error: lastError || { type: 'unknown_error', message: '推荐生成失败' }
        });
      }

      return res.status(200).json({
        success: true,
        task,
        data: parsed,
        usage: null,
      });
    }

    // ── R4 Invocation Helper (used by W3 handler) ────────────────────────────
    async function invokeR4Evaluation(highRiskMods, requirements, gaps) {
      const verdicts = [];
      let callCount = 0;

      for (let i = 0; i < highRiskMods.length && callCount < MAX_R4_CALLS_PER_RUN; i += MAX_R4_BATCH_SIZE) {
        const batch = highRiskMods.slice(i, i + MAX_R4_BATCH_SIZE);
        callCount++;

        let batchResult = null;
        let _lastError = null;

        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 45000);

            const response = await fetch('https://api.deepseek.com/anthropic/messages', {
              method: 'POST',
              headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
              },
              body: JSON.stringify({
                model: 'deepseek-v4-flash',
                max_tokens: 2048,
                system: SEMANTIC_EVALUATION_SYSTEM_PROMPT,
                messages: [{ role: 'user', content: buildSemanticEvaluationPrompt(batch, requirements, gaps) }],
              }),
              signal: controller.signal,
            });

            clearTimeout(timeout);

            if (!response.ok) {
              lastError = { type: 'deepseek_error', message: `API ${response.status}` };
              continue;
            }

            const raw = await response.json();
            const textBlock = raw.content?.find(block => block.type === 'text');
            if (!textBlock?.text) {
              lastError = { type: 'invalid_response', message: '格式异常' };
              continue;
            }

            let parsed;
            try {
              parsed = JSON.parse(stripMarkdown(textBlock.text));
            } catch {
              lastError = { type: 'invalid_json', message: 'JSON 解析失败' };
              continue;
            }

            if (parsed.verdicts && Array.isArray(parsed.verdicts)) {
              batchResult = parsed.verdicts;
              lastError = null;
              break;
            } else {
              lastError = { type: 'invalid_format', message: '缺少 verdicts' };
            }
          } catch (err) {
            if (err.name === 'AbortError') {
              return verdicts; // Return whatever we have
            }
            lastError = { type: 'internal_error', message: err.message };
          }
        }

        if (batchResult) {
          verdicts.push(...batchResult);
        } else {
          // Fail-safe: mark all modifications in this batch as blocked
          for (const mod of batch) {
            verdicts.push({ modId: mod.id, verdict: 'fail', issues: [{ issueType: 'evaluation_failed', severity: 'critical', explanation: '语义评估失败，已阻止' }] });
          }
        }
      }

      // Handle overflow (not evaluated)
      const evaluatedIds = new Set(verdicts.map(v => v.modId));
      for (const mod of highRiskMods) {
        if (!evaluatedIds.has(mod.id)) {
          verdicts.push({ modId: mod.id, verdict: 'fail', issues: [{ issueType: 'pending_evaluation', severity: 'important', explanation: '超出评估上限，待评估' }] });
        }
      }

      return verdicts;
    }

    // ── R4: Semantic Evaluation ──────────────────────────────────────────────
    if (task === 'semantic-evaluation') {
      if (!payload || !payload.modifications || !Array.isArray(payload.modifications)) {
        return res.status(400).json({
          success: false,
          error: { type: 'invalid_payload', message: '缺少必要字段: modifications' }
        });
      }

      const modifications = payload.modifications;
      const verdicts = [];
      let callCount = 0;

      // Batch processing
      for (let i = 0; i < modifications.length && callCount < MAX_R4_CALLS_PER_RUN; i += MAX_R4_BATCH_SIZE) {
        const batch = modifications.slice(i, i + MAX_R4_BATCH_SIZE);
        callCount++;

        let batchResult = null;
        let _lastError = null;

        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 45000);

            const response = await fetch('https://api.deepseek.com/anthropic/messages', {
              method: 'POST',
              headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
              },
              body: JSON.stringify({
                model: 'deepseek-v4-flash',
                max_tokens: 2048,
                system: SEMANTIC_EVALUATION_SYSTEM_PROMPT,
                messages: [{ role: 'user', content: buildSemanticEvaluationPrompt(batch) }],
              }),
              signal: controller.signal,
            });

            clearTimeout(timeout);

            if (!response.ok) {
              lastError = { type: 'deepseek_error', message: `API ${response.status}` };
              continue;
            }

            const raw = await response.json();
            const textBlock = raw.content?.find(block => block.type === 'text');
            if (!textBlock?.text) {
              lastError = { type: 'invalid_response', message: '格式异常' };
              continue;
            }

            let parsed;
            try {
              parsed = JSON.parse(stripMarkdown(textBlock.text));
            } catch {
              lastError = { type: 'invalid_json', message: 'JSON 解析失败' };
              continue;
            }

            if (parsed.verdicts && Array.isArray(parsed.verdicts)) {
              batchResult = parsed.verdicts;
              lastError = null;
              break;
            } else {
              lastError = { type: 'invalid_format', message: '缺少 verdicts' };
            }
          } catch (err) {
            if (err.name === 'AbortError') {
              return res.status(504).json({ success: false, error: { type: 'timeout', message: '超时' } });
            }
            lastError = { type: 'internal_error', message: err.message };
          }
        }

        if (batchResult) {
          verdicts.push(...batchResult);
        } else {
          // Fail-safe: mark all modifications in this batch as blocked
          for (const mod of batch) {
            verdicts.push({ modId: mod.modId, verdict: 'fail', issues: [{ issueType: 'evaluation_failed', severity: 'critical', explanation: '语义评估失败，已阻止' }] });
          }
        }
      }

      // Handle overflow (not evaluated)
      const evaluatedIds = new Set(verdicts.map(v => v.modId));
      for (const mod of modifications) {
        if (!evaluatedIds.has(mod.modId)) {
          verdicts.push({ modId: mod.modId, verdict: 'fail', issues: [{ issueType: 'pending_evaluation', severity: 'important', explanation: '超出评估上限，待评估' }] });
        }
      }

      return res.status(200).json({
        success: true,
        task,
        data: { verdicts },
        usage: null,
      });
    }

  } catch (err) {
    console.error('[resume-analysis] Error:', err.name, err.message);
    if (err.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        error: { type: 'timeout', message: 'AI 请求超时，请稍后重试' }
      });
    }
    return res.status(500).json({
      success: false,
      error: { type: 'internal_error', message: '服务器内部错误' }
    });
  }
}

// ─── W3 Resume Optimization Helpers ─────────────────────────────────────────

const RESUME_OPTIMIZATION_SYSTEM_PROMPT = `你是 Growth OS 的简历优化专家。你的职责是：基于岗位要求和候选人证据，提出真实、可信的简历优化建议。

## 硬规则

1. 只优化有证据支持的内容，禁止编造。
2. 不要发明经历、所有权、领导力、范围、数字、成果、技能、工具、学历、证书、语言能力。
3. 不要隐藏结构性差距。
4. 不要将能力/经验差距伪装成已解决。
5. CandidateFact 是用户授权的事实约束：当它与简历冲突时，以 CandidateFact 为准。
6. learning-signal / activity-signal / reflection 是弱信号，不能证明能力。
7. 输出严格为 JSON 格式，不要包含任何其他文字。
8. 每个修改建议必须有明确的 sourceText 和 proposedText。
9. 不要强制为每个 requirement 生成修改建议。
10. 零修改建议是有效输出。
11. 不要使用 "active version" / "currentVersionId" 等内部术语。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "strategy": "优化策略概述（3-5条）",
  "modifications": [
    {
      "scope": "requirement-targeted",
      "targetRequirementId": "req-1",
      "targetGapId": "gap-1",
      "resumeSection": "experience",
      "sourceText": "原始简历文本",
      "proposedText": "建议修改文本",
      "modificationType": "rewrite",
      "rationale": "修改理由",
      "evidenceIds": ["ev-1"],
      "candidateFactIds": ["cf-1"],
      "generatorRiskHint": "low",
      "changesClaimMeaning": false
    }
  ],
  "blockedOpportunities": [
    {
      "requirementId": "req-2",
      "reason": "无法安全优化"
    }
  ],
  "clarificationQuestions": [
    {
      "requirementId": "req-3",
      "question": "...",
      "reason": "..."
    }
  ],
  "summary": {
    "proposed": 3,
    "blocked": 1,
    "highRisk": 0,
    "representationGapsAddressed": 2
  }
}`;

function buildResumeOptimizationPrompt(payload) {
  const lines = [
    '## 岗位 JD',
    '',
    payload.jdRaw || '无 JD',
    '',
    '## 岗位要求',
    '',
    JSON.stringify(payload.requirements, null, 2),
    '',
    '## W2 匹配结果',
    '',
    JSON.stringify(payload.matches, null, 2),
    '',
    '## W2 差距诊断',
    '',
    JSON.stringify(payload.gaps, null, 2),
    '',
    '## 候选人简历',
    '',
    payload.resumeContent || '无简历内容',
    '',
    '## 候选人事实（CandidateFact，用户授权约束）',
    '',
    JSON.stringify(payload.candidateFacts || [], null, 2),
    '',
    '## 证据列表',
    '',
    JSON.stringify(payload.evidence || [], null, 2),
    '',
    '请基于以上数据，严格输出简历优化 JSON。',
  ];
  return lines.join('\n');
}

function validateW3Output(data, resumeVersion) {
  if (!data) return { valid: false, error: '空输出' };
  if (!data.strategy) return { valid: false, error: '缺少 strategy' };

  const modifications = Array.isArray(data.modifications) ? data.modifications : [];
  const validMods = [];

  for (let i = 0; i < modifications.length; i++) {
    const mod = modifications[i];
    if (!mod.sourceText || !mod.proposedText) continue;
    if (!['requirement-targeted', 'general'].includes(mod.scope)) continue;

    // Server validates anchor against actual ResumeVersion
    const occurrences = findAllOccurrences(resumeVersion.content, mod.sourceText);
    if (occurrences.length === 0) continue; // reject: source text not found

    const occurrenceIndex = mod.occurrenceIndex != null && mod.occurrenceIndex < occurrences.length
      ? mod.occurrenceIndex
      : 0;

    validMods.push({
      id: `mod-${i + 1}`,
      scope: mod.scope,
      targetRequirementId: mod.targetRequirementId || null,
      targetGapId: mod.targetGapId || null,
      resumeSection: mod.resumeSection || 'other',
      resumeAnchor: {
        resumeVersionId: resumeVersion.id,
        sourceText: mod.sourceText,
        sourceHash: sha256(mod.sourceText),
        occurrenceIndex,
      },
      proposedText: mod.proposedText,
      modificationType: mod.modificationType || 'rewrite',
      rationale: mod.rationale || '',
      evidenceIds: Array.isArray(mod.evidenceIds) ? mod.evidenceIds : [],
      candidateFactIds: Array.isArray(mod.candidateFactIds) ? mod.candidateFactIds : [],
      generatorRiskHint: ['low', 'medium', 'high'].includes(mod.generatorRiskHint) ? mod.generatorRiskHint : 'low',
      changesClaimMeaning: !!mod.changesClaimMeaning,
      riskLevel: 'low',  // server-assigned later
      requiresR4: false, // server-assigned later
      status: 'proposed',
    });
  }

  const clarifications = Array.isArray(data.clarificationQuestions) ? data.clarificationQuestions.slice(0, MAX_CLARIFICATION_QUESTIONS) : [];

  return {
    valid: true,
    result: {
      strategy: data.strategy || '',
      modifications: validMods,
      blockedOpportunities: Array.isArray(data.blockedOpportunities) ? data.blockedOpportunities : [],
      clarificationQuestions: clarifications.map((cq, i) => ({
        id: `cq-${i + 1}`,
        requirementId: cq.requirementId,
        question: cq.question,
        reason: cq.reason,
      })),
      summary: {
        proposed: validMods.length,
        blocked: Array.isArray(data.blockedOpportunities) ? data.blockedOpportunities.length : 0,
        highRisk: 0,  // server-assigned
        representationGapsAddressed: data.summary?.representationGapsAddressed || 0,
      },
      metadata: {
        generatorVersion: 'W3-v1',
        generatedAt: new Date().toISOString(),
        r4Evaluated: 0,
        r4Passed: 0,
        r4Warnings: 0,
        r4Failed: 0,
      },
    },
  };
}

// ─── R4 Semantic Evaluation Helpers ─────────────────────────────────────────

const SEMANTIC_EVALUATION_SYSTEM_PROMPT = `你是 Growth OS 的简历声明审计员。你的职责是：判断建议的简历修改是否实质性地增加了候选人声明，超出所提供证据的支持范围。

## 硬规则

1. 只评估提供的修改建议，不要重写或修复。
2. 不要创建事实。
3. 不要使用历史 AI 分析结论作为证据。
4. 如果修改引入了新的所有权、领导力、范围、数字、成果、能力声明，且证据不支持，则判定为 fail。
5. 如果修改只是更清晰地表达已有证据，则判定为 pass。
6. 如果修改处于边界，则判定为 warning。
7. 输出严格为 JSON 格式，不要包含任何其他文字。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "verdicts": [
    {
      "modId": "mod-1",
      "verdict": "pass",
      "issues": []
    }
  ]
}`;

function buildSemanticEvaluationPrompt(modifications, requirements, gaps) {
  const lines = [
    '## 岗位要求',
    '',
    JSON.stringify(requirements, null, 2),
    '',
    '## 差距诊断',
    '',
    JSON.stringify(gaps, null, 2),
    '',
    '## 待评估的修改建议',
    '',
    JSON.stringify(modifications.map(m => ({
      modId: m.id,
      sourceText: m.resumeAnchor?.sourceText || '',
      proposedText: m.proposedText,
      targetRequirementId: m.targetRequirementId,
      referencedEvidenceIds: m.evidenceIds,
      referencedCandidateFactIds: m.candidateFactIds,
    })), null, 2),
    '',
    '请逐一评估每个修改建议，严格输出 JSON。',
  ];
  return lines.join('\n');
}

// ─── Resume Anchor Helpers ──────────────────────────────────────────────────

export function findAllOccurrences(content, searchText) {
  const results = [];
  if (!content || !searchText) return results;
  let idx = 0;
  while (true) {
    const found = content.indexOf(searchText, idx);
    if (found === -1) break;
    results.push({ index: found, text: searchText });
    idx = found + 1;
  }
  return results;
}

export function createResumeAnchor(resumeVersion, sourceText, occurrenceIndex) {
  return {
    resumeVersionId: resumeVersion.id,
    sourceText,
    sourceHash: sha256(sourceText),
    occurrenceIndex,
  };
}

export function isModificationStale(modification, currentState) {
  const anchor = modification.resumeAnchor;
  const version = currentState.resumeVersions.find(v => v.id === anchor.resumeVersionId);
  if (!version) return true;

  const occurrences = findAllOccurrences(version.content, anchor.sourceText);
  if (anchor.occurrenceIndex >= occurrences.length) return true;

  const currentOccurrence = occurrences[anchor.occurrenceIndex];
  const currentHash = sha256(currentOccurrence.text);
  return currentHash !== anchor.sourceHash;
}

// ─── Server-Side High-Risk Selection ────────────────────────────────────────

export function requiresR4(modification, _sourceContext) {
  const src = modification.resumeAnchor?.sourceText || '';
  const prop = modification.proposedText || '';

  // Deterministic signals
  if (introducesNumber(src, prop)) return true;
  if (introducesOwnership(src, prop)) return true;
  if (strengthensScope(src, prop)) return true;
  if (strengthensOutcome(src, prop)) return true;
  if (strengthensCapability(src, prop)) return true;
  if (strengthensSeniority(src, prop)) return true;
  if (impliesStructuralEligibility(src, prop)) return true;

  // Generator hint (can ADD, never SUBTRACT)
  if (modification.generatorRiskHint === 'high') return true;
  if (modification.changesClaimMeaning === true) return true;

  return false;
}

function introducesNumber(src, prop) {
  const srcNumbers = (src.match(/\d+/g) || []);
  const propNumbers = (prop.match(/\d+/g) || []);
  return propNumbers.some(n => !srcNumbers.includes(n));
}

function introducesOwnership(src, prop) {
  const ownershipTerms = ['led', 'owned', 'directed', 'headed', '主导', '负责', '领导', '管理'];
  return ownershipTerms.some(t => !src.includes(t) && prop.includes(t));
}

function strengthensScope(src, prop) {
  const scopeTerms = ['cross-functional', 'global', 'enterprise', 'company-wide', '跨区域', '全球', '企业级', '跨部门'];
  return scopeTerms.some(t => !src.includes(t) && prop.includes(t));
}

function strengthensOutcome(src, prop) {
  const outcomeTerms = ['increased', 'reduced', 'improved', 'decreased', '增长', '减少', '提高', '降低', '优化'];
  return outcomeTerms.some(t => !src.includes(t) && prop.includes(t));
}

function strengthensCapability(src, prop) {
  const capabilityTerms = ['proficient', 'expert', 'mastered', '熟练', '精通', '专家', '掌握'];
  return capabilityTerms.some(t => !src.includes(t) && prop.includes(t));
}

function strengthensSeniority(src, prop) {
  const seniorityTerms = ['senior', 'lead', 'principal', '高级', '资深', '首席', '主管'];
  return seniorityTerms.some(t => !src.includes(t) && prop.includes(t));
}

function impliesStructuralEligibility(src, prop) {
  const eligibilityTerms = ['bachelor', 'master', 'phd', 'degree', 'certified', 'licensed', '本科', '硕士', '博士', '学位', '证书'];
  return eligibilityTerms.some(t => !src.includes(t) && prop.includes(t));
}

// ─── SHA-256 Helper ─────────────────────────────────────────────────────────

function sha256(text) {
  // Simple hash for v1 — in browser environment use crypto.subtle
  // For Node.js/Vercel, use crypto module
  try {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(text).digest('hex');
  } catch {
    // Fallback for environments without crypto
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }
}

// ─── W4 Recommendation Helpers ─────────────────────────────────────────────

const RECOMMENDATION_SYSTEM_PROMPT = `你是 Growth OS 的求职行动规划专家。你的职责是：基于岗位分析、匹配差距和简历优化结果，生成可执行的、证据支持的未来行动建议。

## 硬规则

1. 每个建议必须关联到具体的 W1 岗位要求或 W2 差距。
2. 不要编造候选人已经具备的能力、经历或资格。
3. 不要声称完成某个任务就等于能力已证明或差距已解决。
4. 不要隐藏结构性差距。
5. 不要生成通用职业建议，所有建议必须有明确的岗位/差距溯源。
6. 不要推荐与已解决的简历优化重复的呈现性建议。
7. 输出严格为 JSON 格式，不要包含任何其他文字。
8. 零建议是有效输出（如果没有可执行的行动）。
9. 不要使用 "active version" / "currentVersionId" 等内部术语。

## 输出格式

请严格输出以下 JSON 格式（不要包含任何其他文字）：

{
  "strategy": "整体行动策略概述",
  "recommendations": [
    {
      "scope": "gap-targeted",
      "targetRequirementId": "req-1",
      "targetGapIds": ["gap-1"],
      "relatedGapIds": ["gap-2"],
      "type": "practice",
      "title": "完成 SQL 实战项目",
      "rationale": "岗位需要 SQL 能力，当前证据不足",
      "action": {
        "description": "完成 3 个 SQL 实战项目并保存代码",
        "suggestedSteps": ["选择数据集", "编写复杂查询", "保存到 GitHub"]
      },
      "evidenceIds": ["ev-1"],
      "candidateFactIds": [],
      "generatorPriorityHint": "high",
      "expectedEvidence": "GitHub 仓库中的 SQL 项目代码"
    }
  ],
  "blockedRecommendations": [
    {
      "requirementId": "req-2",
      "gapId": "gap-2",
      "reason": "结构性年限差距，无法通过短期行动解决"
    }
  ],
  "summary": {
    "total": 1,
    "critical": 0,
    "high": 1,
    "medium": 0,
    "low": 0,
    "structural": 1
  }
}`;

function buildRecommendationPrompt(payload) {
  const lines = [
    '## 岗位 JD',
    '',
    payload.jdRaw || '无 JD',
    '',
    '## 岗位要求',
    '',
    JSON.stringify(payload.requirements, null, 2),
    '',
    '## W2 匹配结果',
    '',
    JSON.stringify(payload.matches, null, 2),
    '',
    '## W2 差距诊断',
    '',
    JSON.stringify(payload.gaps, null, 2),
    '',
    '## W3 简历优化结果',
    '',
    JSON.stringify(payload.modifications || [], null, 2),
    '',
    '## W3 无法安全优化的机会',
    '',
    JSON.stringify(payload.blockedOpportunities || [], null, 2),
    '',
    '## 候选人事实（CandidateFact，用户授权约束）',
    '',
    JSON.stringify(payload.candidateFacts || [], null, 2),
    '',
    '## 证据列表',
    '',
    JSON.stringify(payload.evidence || [], null, 2),
    '',
    '请基于以上数据，严格输出推荐 JSON。',
  ];
  return lines.join('\n');
}

function validateW4Output(data, payload) {
  if (!data) return { valid: false, error: '空输出' };
  if (!data.strategy) return { valid: false, error: '缺少 strategy' };

  const requirements = payload.requirements || [];
  const gaps = payload.gaps || [];
  const modifications = payload.modifications || [];
  const reqIdSet = new Set(requirements.map(r => r.id));
  const gapIdSet = new Set(gaps.map(g => g.id));
  const gapMap = new Map(gaps.map(g => [g.id, g]));

  // Backward compatibility: normalize structuralSubtype for historical runs
  for (const gap of gaps) {
    if (gap.type === 'structural' && !gap.structuralSubtype) {
      gap.structuralSubtype = 'immutable'; // Conservative fallback: treat unknown structural as immutable
    }
  }

  // W3 → W4 suppression: identify representation gaps safely addressed by W3
  const addressedReprGaps = new Set();
  for (const mod of modifications) {
    if (mod.status === 'proposed' && !mod.requiresR4) {
      // Safe usable W3 proposal
      for (const gid of (mod.targetGapIds || [])) {
        const gap = gapMap.get(gid);
        if (gap && gap.type === 'representation') {
          addressedReprGaps.add(gid);
        }
      }
    }
  }

  const recommendations = Array.isArray(data.recommendations) ? data.recommendations : [];
  const validRecs = [];
  const seenKeys = new Set();

  for (let i = 0; i < recommendations.length; i++) {
    const rec = recommendations[i];

    // Validate scope
    if (!['gap-targeted', 'requirement-targeted'].includes(rec.scope)) continue;

    // Validate targetRequirementId
    if (rec.targetRequirementId && !reqIdSet.has(rec.targetRequirementId)) continue;

    // Validate targetGapIds
    const targetGapIds = Array.isArray(rec.targetGapIds) ? rec.targetGapIds : [];
    if (rec.scope === 'gap-targeted' && targetGapIds.length === 0) continue;
    const allGapsValid = targetGapIds.every(gid => gapIdSet.has(gid));
    if (!allGapsValid) continue;

    // Validate gap/requirement traceability
    if (rec.targetRequirementId) {
      for (const gid of targetGapIds) {
        const gap = gapMap.get(gid);
        if (gap && gap.requirementId !== rec.targetRequirementId) return { valid: false, error: `gap ${gid} 的 requirementId 不匹配` };
      }
    }

    // Validate relatedGapIds
    const relatedGapIds = Array.isArray(rec.relatedGapIds) ? rec.relatedGapIds : [];
    if (relatedGapIds.some(gid => !gapIdSet.has(gid))) continue;

    // Validate evidence/candidateFact references
    const evidenceIds = Array.isArray(rec.evidenceIds) ? rec.evidenceIds : [];
    const candidateFactIds = Array.isArray(rec.candidateFactIds) ? rec.candidateFactIds : [];

    // W3 → W4 suppression: skip redundant presentation advice for safely addressed representation gaps
    const gapType = targetGapIds.length > 0 ? gapMap.get(targetGapIds[0])?.type : null;
    if (gapType === 'representation' && rec.type !== 'clarify') {
      const allTargetGapsAddressed = targetGapIds.every(gid => addressedReprGaps.has(gid));
      if (allTargetGapsAddressed) continue; // W3 already safely addressed this
    }

    // Dedup key
    const dedupKey = `${rec.type}|${rec.targetRequirementId}|${[...targetGapIds].sort().join(',')}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    // Server assigns priority and resolvability
    const priority = assignPriority(rec, gapType, requirements, gaps);
    const structuralSubtype = gapType === 'structural' ? gapMap.get(targetGapIds[0])?.structuralSubtype : null;
    const resolvability = assignResolvability(gapType, rec.type, structuralSubtype);

    validRecs.push({
      id: `rec-${i + 1}`,
      scope: rec.scope,
      targetRequirementId: rec.targetRequirementId || null,
      targetGapIds,
      relatedGapIds,
      type: rec.type || 'other',
      title: rec.title || '',
      rationale: rec.rationale || '',
      action: {
        description: rec.action?.description || '',
        suggestedSteps: Array.isArray(rec.action?.suggestedSteps) ? rec.action.suggestedSteps : [],
      },
      evidenceIds,
      candidateFactIds,
      priority,
      resolvability,
      sourceGapType: gapType || null,
      status: 'proposed',
      expectedEvidence: rec.expectedEvidence || null,
      requiresReassessment: ['practice', 'build-project', 'collect-evidence', 'learn'].includes(rec.type),
      integrationState: {
        duplicateOfTaskId: null,
      },
    });
  }

  const blocked = Array.isArray(data.blockedRecommendations) ? data.blockedRecommendations.filter(b =>
    b.requirementId && reqIdSet.has(b.requirementId) && b.gapId && gapIdSet.has(b.gapId)
  ) : [];

  // R5 bounded lexical safety: reject recommendations implying current-state resolution
  const safeRecs = validRecs.filter(rec => !hasUnsafeResolutionLanguage(rec));

  // All-invalid check: if model returned recommendations but all were invalid, fail W4
  if (recommendations.length > 0 && safeRecs.length === 0) {
    return { valid: false, error: '所有推荐均无效' };
  }

  return {
    valid: true,
    result: {
      strategy: data.strategy || '',
      recommendations: safeRecs,
      blockedRecommendations: blocked,
      summary: {
        total: safeRecs.length,
        critical: safeRecs.filter(r => r.priority === 'critical').length,
        high: safeRecs.filter(r => r.priority === 'high').length,
        medium: safeRecs.filter(r => r.priority === 'medium').length,
        low: safeRecs.filter(r => r.priority === 'low').length,
        structural: blocked.length,
      },
      metadata: {
        generatorVersion: 'W4-v1',
        generatedAt: new Date().toISOString(),
      },
    },
  };
}

// ─── R5 Bounded Lexical Safety ──────────────────────────────────────────────

const UNSAFE_RESOLUTION_PATTERNS = [
  /gap\s*(is\s*)?resolved/i,
  /requirement\s*(is\s*)?satisfied/i,
  /candidate\s*(is\s*)?now\s*qualified/i,
  /capability\s*(is\s*)?proven/i,
  /eligibility\s*(is\s*)?confirmed/i,
  /completing\s*this\s*action\s*proves\s*qualification/i,
  /completing\s*this\s*action\s*satisfies\s*(the\s*)?requirement/i,
  /差距已解决/,
  /要求已满足/,
  /候选人已具备/,
  /能力已证明/,
  /资格已确认/,
  /完成此行动即可证明资格/,
  /完成此行动即可满足要求/,
];

function hasUnsafeResolutionLanguage(rec) {
  const text = [
    rec.title || '',
    rec.rationale || '',
    rec.action?.description || '',
    ...(rec.action?.suggestedSteps || []),
    rec.expectedEvidence || '',
  ].join(' ').toLowerCase();

  return UNSAFE_RESOLUTION_PATTERNS.some(pattern => pattern.test(text));
}

function assignPriority(rec, gapType, requirements, gaps) {
  // Deterministic server-assigned priority
  // Gap.severity is PRIMARY determinant
  // Find the most severe gap among target gaps
  let severity = 'minor';
  if (gaps && rec.targetGapIds?.length > 0) {
    const severities = rec.targetGapIds
      .map(gid => gaps.find(g => g.id === gid)?.severity)
      .filter(Boolean);
    if (severities.includes('critical')) severity = 'critical';
    else if (severities.includes('important')) severity = 'important';
  }

  // Structural/uncertain/representation → always low
  if (gapType === 'structural') return 'low';
  if (gapType === 'uncertain') return 'low';
  if (gapType === 'representation') return 'low';

  // Capability: severity-based
  if (gapType === 'capability') {
    if (severity === 'critical') return 'high';
    if (severity === 'important') return 'medium';
    return 'low';
  }

  // Experience: severity-based
  if (gapType === 'experience') {
    if (severity === 'critical') return 'high';
    if (severity === 'important') return 'medium';
    return 'low';
  }

  // Evidence: severity-based
  if (gapType === 'evidence') {
    if (severity === 'critical') return 'medium';
    if (severity === 'important') return 'medium';
    return 'low';
  }

  // Position-fit: strategic actions are medium priority
  if (gapType === 'position-fit') return 'medium';

  return 'low';
}

function assignResolvability(gapType, _recType, structuralSubtype = null) {
  if (gapType === 'structural') {
    if (structuralSubtype === 'obtainable') return 'partial';
    return 'not-directly-resolvable'; // immutable or eligibility-uncertain
  }
  if (gapType === 'uncertain') return 'not-directly-resolvable';
  if (gapType === 'experience') return 'partial';
  if (gapType === 'position-fit') return 'strategic';
  if (gapType === 'capability') return 'direct';
  if (gapType === 'evidence') return 'direct';
  if (gapType === 'representation') return 'direct';
  return 'partial';
}

// ─── W4 Provenance Construction ─────────────────────────────────────────────

/**
 * Build recommendationProvenance from surviving recommendations.
 * Only includes evidence/CFs actually referenced by valid recommendations.
 */
export function buildRecommendationProvenance(recommendations, matchingProvenance, resumeOptimizationProvenance) {
  const evidenceIdSet = new Set();
  const candidateFactIdSet = new Set();

  for (const rec of recommendations) {
    for (const eid of (rec.evidenceIds || [])) evidenceIdSet.add(eid);
    for (const cfid of (rec.candidateFactIds || [])) candidateFactIdSet.add(cfid);
  }

  // Resolve from historical run-scoped provenance
  const allEvidence = [
    ...(matchingProvenance?.evidence || []),
    ...(resumeOptimizationProvenance?.evidence || []),
  ];
  const allCFs = [
    ...(matchingProvenance?.candidateFacts || []),
    ...(resumeOptimizationProvenance?.candidateFacts || []),
  ];

  const evidence = allEvidence.filter(e => evidenceIdSet.has(e.contextId));
  const candidateFacts = allCFs.filter(cf => candidateFactIdSet.has(cf.contextId));

  return {
    evidence,
    candidateFacts,
  };
}
