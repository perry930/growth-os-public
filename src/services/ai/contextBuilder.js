/**
 * Context Builder — W0 (Code-only)
 *
 * Responsibilities:
 *   Resolve → Normalize → Filter → Rank → Budget → Assemble Context
 *
 * W0 MUST NOT:
 *   - perform semantic candidate-job reasoning
 *   - determine match / gap / contradiction
 *   - call AI
 *   - mutate DataContext
 *   - persist anything
 */

// ─── Position Compatibility Resolver ─────────────────────────────────────────

/**
 * Resolve position from positionId.
 * Temporary compatibility: positionId = company.id
 * Future: positionId → Position entity
 */
function resolvePosition(state, positionId) {
  const company = state.companies.find(c => c.id === positionId);
  if (!company) return null;
  return {
    id: company.id,
    companyName: company.name,
    positionName: company.position,
    department: company.department,
    city: company.city,
    status: company.status,
    jdRequirements: company.jdRequirements,
    jdKeywords: company.jdKeywords,
  };
}

// ─── Resume Resolver ────────────────────────────────────────────────────────

function resolveResume(state, resumeVersionId) {
  const version = state.resumeVersions.find(v => v.id === resumeVersionId);
  if (!version) return { resume: null, version: null };
  const resume = state.resumes.find(r => r.id === version.resumeId);
  return {
    resume: resume ? {
      id: resume.id,
      name: resume.name,
      type: resume.type,
      versionId: version.id,
      versionNumber: version.versionNumber,
      versionLabel: version.label,
      content: version.content,
    } : null,
    version,
  };
}

// ─── CandidateFact Filter ───────────────────────────────────────────────────

function getActiveCandidateFacts(state) {
  return (state.candidateFacts || []).filter(f => f.status === 'active');
}

// ─── EvidenceRef Extraction ────────────────────────────────────────────────

function extractResumeEvidence(resume) {
  if (!resume || !resume.content) return [];
  return [{
    sourceType: 'resume-version',
    sourceId: resume.versionId,
    sourceField: 'content',
    excerpt: resume.content.slice(0, 500),
    evidenceType: 'claim',
    timestamp: null,
  }];
}

function extractInterviewEvidence(state, positionId) {
  const interviews = (state.interviews || [])
    .filter(i => i.companyId === positionId)
    .sort((a, b) => (b.interviewDate || '').localeCompare(a.interviewDate || ''))
    .slice(0, 5);

  const refs = [];
  interviews.forEach(iv => {
    if (iv.questions && iv.questions.length > 0) {
      iv.questions.forEach(q => {
        if (q.question) {
          refs.push({
            sourceType: 'interview',
            sourceId: iv.id,
            sourceField: 'questions',
            excerpt: q.question + (q.myAnswer ? ` → ${q.myAnswer}` : ''),
            evidenceType: q.myAnswer ? 'claim-at-interview' : 'observation',
            timestamp: iv.interviewDate || null,
          });
        }
      });
    }
  });
  return refs;
}

function extractKnowledgeEvidence(state, positionId) {
  const knowledge = [
    ...(state.books || []),
    ...(state.practices || []),
    ...(state.insights || []),
  ]
    .filter(k => !positionId || k.linkedCompanyId === positionId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 10);

  return knowledge.map(k => ({
    sourceType: k.sessionMinutes !== undefined ? 'knowledge'
      : k.practiceType !== undefined ? 'practice'
      : 'knowledge',
    sourceId: k.id,
    sourceField: 'summary',
    excerpt: k.summary || k.coreView || k.title,
    evidenceType: 'learning-signal',
    timestamp: k.createdAt || null,
  }));
}

function extractTodoEvidence(state, positionId) {
  const todos = (state.tasks || [])
    .filter(t => t.completedAt && (!positionId || t.linkedCompanyId === positionId))
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
    .slice(0, 10);

  return todos.map(t => ({
    sourceType: 'todo',
    sourceId: t.id,
    sourceField: 'title',
    excerpt: t.title,
    evidenceType: 'activity-signal',
    timestamp: t.completedAt,
  }));
}

function extractGrowthEvidence(state) {
  const reviews = (state.reviews || [])
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5);

  return reviews.map(r => ({
    sourceType: 'growth',
    sourceId: r.id,
    sourceField: 'review',
    excerpt: (r.completed || '') + ' ' + (r.learned || ''),
    evidenceType: 'reflection',
    timestamp: r.date || null,
  }));
}

// ─── Task-Specific Context Assembly ─────────────────────────────────────────

function buildJobAnalysisContext(state, basis, position, _resumeData, _candidateFacts) {
  return {
    basis,
    position,
    resume: null,
    candidateFacts: [],
    evidence: [],
    metadata: {
      taskType: 'job-analysis',
      builtAt: new Date().toISOString(),
      truncationApplied: [],
      excludedSources: ['resume', 'candidate-facts', 'interview', 'knowledge', 'todo', 'growth', 'ai-summary'],
      warnings: [],
    },
  };
}

function buildMatchingContext(state, basis, position, resumeData, candidateFacts) {
  const warnings = [];
  const truncationApplied = [];

  const evidence = [
    ...extractResumeEvidence(resumeData.resume),
    ...extractInterviewEvidence(state, basis.positionId),
    ...extractKnowledgeEvidence(state, basis.positionId),
    ...extractTodoEvidence(state, basis.positionId),
    ...extractGrowthEvidence(state),
  ];

  return {
    basis,
    position,
    resume: resumeData.resume,
    candidateFacts,
    evidence,
    metadata: {
      taskType: 'matching',
      builtAt: new Date().toISOString(),
      truncationApplied,
      excludedSources: ['ai-summary', 'analysis-snapshot'],
      warnings,
    },
  };
}

function buildResumeOptimizationContext(state, basis, position, resumeData, candidateFacts) {
  return {
    basis,
    position,
    resume: resumeData.resume,
    candidateFacts,
    evidence: [
      ...extractInterviewEvidence(state, basis.positionId),
      ...extractKnowledgeEvidence(state, basis.positionId),
    ],
    metadata: {
      taskType: 'resume-optimization',
      builtAt: new Date().toISOString(),
      truncationApplied: [],
      excludedSources: ['ai-summary', 'analysis-snapshot'],
      warnings: [],
    },
  };
}

function buildRecommendationContext(state, basis, position, resumeData, candidateFacts) {
  return {
    basis,
    position,
    resume: resumeData.resume,
    candidateFacts,
    evidence: [
      ...extractInterviewEvidence(state, basis.positionId),
      ...extractKnowledgeEvidence(state, basis.positionId),
    ],
    // W3 results needed for W3 → W4 suppression
    modifications: resumeData.modifications || [],
    blockedOpportunities: resumeData.blockedOpportunities || [],
    metadata: {
      taskType: 'recommendation',
      builtAt: new Date().toISOString(),
      truncationApplied: [],
      excludedSources: ['ai-summary', 'analysis-snapshot', 'todo', 'growth'],
      warnings: [],
    },
  };
}

function buildSemanticEvaluationContext(state, basis, position, _resumeData, _candidateFacts) {
  return {
    basis,
    position,
    resume: resumeData.resume,
    candidateFacts: [],
    evidence: [],
    metadata: {
      taskType: 'semantic-evaluation',
      builtAt: new Date().toISOString(),
      truncationApplied: [],
      excludedSources: ['interview', 'knowledge', 'todo', 'growth', 'ai-summary', 'analysis-snapshot'],
      warnings: [],
    },
  };
}

// ─── Public API ─────────────────────────────────────────────────────────────

const BUILDERS = {
  'job-analysis': buildJobAnalysisContext,
  'matching': buildMatchingContext,
  'resume-optimization': buildResumeOptimizationContext,
  'recommendation': buildRecommendationContext,
  'semantic-evaluation': buildSemanticEvaluationContext,
};

export function buildContext(state, { positionId, resumeVersionId, jdRaw, taskType }) {
  if (!BUILDERS[taskType]) {
    return { error: `Unsupported taskType: ${taskType}` };
  }

  // Resolve position
  const position = resolvePosition(state, positionId);
  if (!position) {
    return { error: 'Invalid positionId' };
  }

  // Resolve resume
  const resumeData = resolveResume(state, resumeVersionId);
  if (!resumeData.resume) {
    return { error: 'Invalid resumeVersionId' };
  }

  // JD validation
  if (!jdRaw || !jdRaw.trim()) {
    return { error: 'Empty jdRaw' };
  }

  // Get active candidate facts
  const candidateFacts = getActiveCandidateFacts(state);

  const basis = { positionId, resumeVersionId, jdRaw: jdRaw.trim() };

  return BUILDERS[taskType](state, basis, position, resumeData, candidateFacts);
}

// ─── Recommendation Provenance ──────────────────────────────────────────────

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
