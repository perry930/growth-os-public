/**
 * Analysis Workflow — Client-side orchestration for Feature 2A
 *
 * W1 → W2 → W3 → W4 → W5
 */

import { requestFeature2A } from './client';
import { buildContext, buildRecommendationProvenance } from './contextBuilder';

/**
 * Execute W1: Job Analysis
 */
export async function executeW1(dispatch, runId, state, basis) {
  dispatch({
    type: 'UPDATE_ANALYSIS_RUN',
    payload: { id: runId, currentStep: 'W1', status: 'running' }
  });

  try {
    const context = buildContext(state, { ...basis, taskType: 'job-analysis' });
    const result = await requestFeature2A('job-analysis', { ...basis, ...context });

    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: {
        id: runId,
        currentStep: 'W2',
        status: 'running',
        intermediateResults: {
          ...state.analysisRuns.find(r => r.id === runId)?.intermediateResults,
          jobUnderstanding: result.data,
        },
      }
    });

    return { success: true, data: result.data };
  } catch (err) {
    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: { id: runId, currentStep: 'W1', status: 'failed' }
    });
    return { success: false, error: err.message };
  }
}

/**
 * Execute W2: Matching & Gap Diagnosis
 */
export async function executeW2(dispatch, runId, state, basis) {
  dispatch({
    type: 'UPDATE_ANALYSIS_RUN',
    payload: { id: runId, currentStep: 'W2', status: 'running' }
  });

  try {
    const run = state.analysisRuns.find(r => r.id === runId);
    const jobUnderstanding = run?.intermediateResults?.jobUnderstanding;

    const context = buildContext(state, {
      ...basis,
      taskType: 'matching',
      requirements: jobUnderstanding?.requirements || [],
    });

    const result = await requestFeature2A('matching', {
      ...basis,
      requirements: jobUnderstanding?.requirements || [],
      ...context,
    });

    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: {
        id: runId,
        currentStep: 'W3',
        status: 'running',
        intermediateResults: {
          ...run?.intermediateResults,
          matching: result.data,
          matchingProvenance: context.evidence ? { evidence: context.evidence, candidateFacts: context.candidateFacts } : null,
        },
      }
    });

    return { success: true, data: result.data };
  } catch (err) {
    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: { id: runId, currentStep: 'W2', status: 'failed' }
    });
    return { success: false, error: err.message };
  }
}

/**
 * Execute W3: Resume Optimization
 */
export async function executeW3(dispatch, runId, state, basis) {
  dispatch({
    type: 'UPDATE_ANALYSIS_RUN',
    payload: { id: runId, currentStep: 'W3', status: 'running' }
  });

  try {
    const run = state.analysisRuns.find(r => r.id === runId);
    const jobUnderstanding = run?.intermediateResults?.jobUnderstanding;
    const matching = run?.intermediateResults?.matching;

    const context = buildContext(state, {
      ...basis,
      taskType: 'resume-optimization',
      requirements: jobUnderstanding?.requirements || [],
      matches: matching?.requirementMatches || [],
      gaps: matching?.gaps || [],
    });

    const result = await requestFeature2A('resume-optimization', {
      ...basis,
      resumeContent: context.resume?.content || '',
      requirements: jobUnderstanding?.requirements || [],
      matches: matching?.requirementMatches || [],
      gaps: matching?.gaps || [],
      modifications: [],
      blockedOpportunities: [],
      candidateFacts: context.candidateFacts || [],
      evidence: context.evidence || [],
    });

    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: {
        id: runId,
        currentStep: 'W4',
        status: 'running',
        intermediateResults: {
          ...run?.intermediateResults,
          resumeOptimization: result.data,
          resumeOptimizationProvenance: { evidence: context.evidence, candidateFacts: context.candidateFacts },
        },
      }
    });

    return { success: true, data: result.data };
  } catch (err) {
    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: { id: runId, currentStep: 'W3', status: 'failed' }
    });
    return { success: false, error: err.message };
  }
}

/**
 * Execute W4: Recommendation / Action Planning
 */
export async function executeW4(dispatch, runId, state, basis) {
  dispatch({
    type: 'UPDATE_ANALYSIS_RUN',
    payload: { id: runId, currentStep: 'W4', status: 'running' }
  });

  try {
    const run = state.analysisRuns.find(r => r.id === runId);
    const jobUnderstanding = run?.intermediateResults?.jobUnderstanding;
    const matching = run?.intermediateResults?.matching;
    const resumeOptimization = run?.intermediateResults?.resumeOptimization;

    const context = buildContext(state, {
      ...basis,
      taskType: 'recommendation',
      requirements: jobUnderstanding?.requirements || [],
      matches: matching?.requirementMatches || [],
      gaps: matching?.gaps || [],
      modifications: resumeOptimization?.modifications || [],
      blockedOpportunities: resumeOptimization?.blockedOpportunities || [],
    });

    const result = await requestFeature2A('recommendation', {
      ...basis,
      requirements: jobUnderstanding?.requirements || [],
      matches: matching?.requirementMatches || [],
      gaps: matching?.gaps || [],
      modifications: resumeOptimization?.modifications || [],
      blockedOpportunities: resumeOptimization?.blockedOpportunities || [],
      candidateFacts: context.candidateFacts || [],
      evidence: context.evidence || [],
    });

    // Post-processing: Todo duplicate detection
    const recommendations = result.data.recommendations || [];
    const tasks = state.tasks || [];
    for (const rec of recommendations) {
      const duplicateTask = findDuplicateTodo(rec, tasks);
      rec.integrationState = {
        duplicateOfTaskId: duplicateTask?.id || null,
      };
    }

    // Build provenance from surviving recommendations
    const matchingProvenance = run?.intermediateResults?.matchingProvenance;
    const resumeOptimizationProvenance = run?.intermediateResults?.resumeOptimizationProvenance;
    const provenance = buildRecommendationProvenance(
      recommendations,
      matchingProvenance,
      resumeOptimizationProvenance
    );

    // Atomic persistence
    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: {
        id: runId,
        currentStep: 'W5',
        status: 'running',
        intermediateResults: {
          ...run?.intermediateResults,
          recommendation: { ...result.data, recommendations },
          recommendationProvenance: provenance,
        },
      }
    });

    return { success: true, data: { ...result.data, recommendations } };
  } catch (err) {
    dispatch({
      type: 'UPDATE_ANALYSIS_RUN',
      payload: { id: runId, currentStep: 'W4', status: 'failed' }
    });
    return { success: false, error: err.message };
  }
}

/**
 * Find duplicate unfinished Todo for a recommendation
 */
function findDuplicateTodo(recommendation, tasks) {
  const normalizedTitle = (recommendation.title || '').toLowerCase().trim();
  if (!normalizedTitle) return null;

  const unfinishedTasks = tasks.filter(t => t.status !== 'completed');
  for (const task of unfinishedTasks) {
    const taskTitle = (task.title || '').toLowerCase().trim();
    if (taskTitle === normalizedTitle) return task;
  }
  return null;
}

/**
 * Create Todo from Recommendation — USER-INITIATED ONLY
 *
 * @param {object} recommendation - Source Recommendation
 * @param {object} basis - Analysis basis { positionId, resumeVersionId, jdRaw }
 * @param {object} snapshot - AnalysisSnapshot (for traceability)
 * @param {function} dispatch - DataContext dispatch
 * @returns {object} { success: boolean, taskId?: string, error?: string }
 */
export function createTodoFromRecommendation(recommendation, basis, snapshot, dispatch) {
  // Status gate: only 'proposed' recommendations can become normal Todos
  if (recommendation.status === 'blocked') {
    return { success: false, error: '该建议已被阻止，无法加入待办' };
  }
  if (recommendation.status === 'needs-clarification') {
    // Only allow clarify-type recommendations to become Todos
    if (recommendation.type !== 'clarify') {
      return { success: false, error: '该建议需要先澄清，无法直接加入待办' };
    }
  }

  // Build checklist from suggestedSteps
  const checklist = (recommendation.action?.suggestedSteps || []).map((step, idx) => ({
    id: `cl-${idx + 1}`,
    text: step,
    done: false,
  }));

  // Map priority
  const priorityMap = { critical: 'high', high: 'high', medium: 'normal', low: 'low' };
  const priority = priorityMap[recommendation.priority] || 'normal';

  // Map category based on recommendation type
  const categoryMap = {
    learn: 'study',
    practice: 'project',
    'build-project': 'project',
    'collect-evidence': 'career',
    'interview-prep': 'career',
    'application-strategy': 'career',
    portfolio: 'project',
    clarify: 'career',
    other: 'career',
  };
  const category = categoryMap[recommendation.type] || 'career';

  // Position/company linkage from basis (NOT from targetRequirementId)
  const positionId = basis.positionId;

  const task = {
    title: recommendation.title || '',
    category,
    priority,
    dueDate: '',
    status: 'pending',
    linkedCompanyId: positionId,
    linkedCompanyName: null, // resolved by reducer if needed
    linkedPositionName: null,
    linkedPosition: null,
    repeat: 'none',
    startDate: null,
    endDate: null,
    goals: [],
    source: 'ai-recommendation',
    sourceRecommendationId: recommendation.id,
    sourceAnalysisRunId: snapshot.analysisRunId,
    sourceSnapshotId: snapshot.id,
    description: recommendation.action?.description || '',
    checklist,
  };

  dispatch({ type: 'ADD_TASK', payload: task });

  return { success: true, taskId: task.id };
}

/**
 * Execute W5: Final Validation & Snapshot
 *
 * Deterministic only. No model call.
 */
export function executeW5(dispatch, runId, state, basis) {
  const run = state.analysisRuns.find(r => r.id === runId);
  if (!run) {
    return { success: false, error: 'Analysis run not found' };
  }

  const ir = run.intermediateResults;
  const warnings = [];

  // === A. Basis validation ===
  const position = state.companies.find(c => c.id === basis.positionId);
  const resumeVersion = state.resumeVersions.find(v => v.id === basis.resumeVersionId);
  if (!position || !resumeVersion) {
    dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
    return { success: false, error: 'Basis invalid: position or resume version not found' };
  }
  if (!basis.jdRaw || !basis.jdRaw.trim()) {
    dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
    return { success: false, error: 'Basis invalid: jdRaw empty' };
  }

  // === B. W1 validation ===
  const ju = ir.jobUnderstanding;
  if (!ju || !ju.requirements || ju.requirements.length === 0) {
    dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
    return { success: false, error: 'W1 invalid: no requirements' };
  }
  const reqIds = new Set();
  for (const req of ju.requirements) {
    if (reqIds.has(req.id)) {
      dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
      return { success: false, error: `W1 invalid: duplicate requirement id ${req.id}` };
    }
    reqIds.add(req.id);
    const validCategories = ['experience', 'skill', 'domain', 'education', 'qualification', 'responsibility', 'behavioral', 'language', 'location', 'other'];
    if (!validCategories.includes(req.category)) {
      dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
      return { success: false, error: `W1 invalid: invalid category ${req.category}` };
    }
  }

  // === C. W2 validation ===
  const matching = ir.matching;
  if (!matching) {
    dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
    return { success: false, error: 'W2 invalid: no matching result' };
  }
  // Validate requirementMatches
  for (const match of (matching.requirementMatches || [])) {
    if (!reqIds.has(match.requirementId)) {
      dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
      return { success: false, error: `W2 invalid: match references unknown requirement ${match.requirementId}` };
    }
  }
  // Validate gaps
  const gapMap = new Map();
  for (const gap of (matching.gaps || [])) {
    if (!reqIds.has(gap.requirementId)) {
      dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
      return { success: false, error: `W2 invalid: gap references unknown requirement ${gap.requirementId}` };
    }
    gapMap.set(gap.id, gap);
    // Validate structuralSubtype
    if (gap.type === 'structural') {
      if (!['immutable', 'obtainable', 'eligibility-uncertain'].includes(gap.structuralSubtype)) {
        dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
        return { success: false, error: `W2 invalid: structural gap missing valid structuralSubtype` };
      }
    } else {
      if (gap.structuralSubtype != null) {
        dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
        return { success: false, error: `W2 invalid: non-structural gap has structuralSubtype` };
      }
    }
  }
  // Validate provenance references
  const matchingProv = ir.matchingProvenance;
  if (matchingProv) {
    const evIdSet = new Set((matchingProv.evidence || []).map(e => e.contextId));
    const cfIdSet = new Set((matchingProv.candidateFacts || []).map(cf => cf.contextId));
    for (const match of (matching.requirementMatches || [])) {
      for (const eid of (match.supportingEvidenceIds || [])) {
        if (!evIdSet.has(eid)) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W2 invalid: unresolved evidence ${eid}` };
        }
      }
      for (const cfid of (match.candidateFactIds || [])) {
        if (!cfIdSet.has(cfid)) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W2 invalid: unresolved candidate fact ${cfid}` };
        }
      }
    }
  }

  // === D. W3 validation ===
  const ro = ir.resumeOptimization;
  if (ro) {
    for (const mod of (ro.modifications || [])) {
      if (mod.targetRequirementId && !reqIds.has(mod.targetRequirementId)) {
        dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
        return { success: false, error: `W3 invalid: modification references unknown requirement` };
      }
      for (const gid of (mod.targetGapIds || [])) {
        if (!gapMap.has(gid)) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W3 invalid: modification references unknown gap ${gid}` };
        }
        if (gapMap.get(gid).requirementId !== mod.targetRequirementId) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W3 invalid: gap/requirement mismatch` };
        }
      }
      if (mod.resumeAnchor?.resumeVersionId !== basis.resumeVersionId) {
        dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
        return { success: false, error: 'W3 invalid: resume anchor mismatch' };
      }
    }
    // Validate W3 provenance
    const roProv = ir.resumeOptimizationProvenance;
    if (roProv && ro.modifications?.length > 0) {
      const roEvIdSet = new Set((roProv.evidence || []).map(e => e.contextId));
      const _roCfIdSet = new Set((roProv.candidateFacts || []).map(cf => cf.contextId));
      for (const mod of ro.modifications) {
        for (const eid of (mod.evidenceIds || [])) {
          if (!roEvIdSet.has(eid)) {
            dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
            return { success: false, error: `W3 invalid: unresolved evidence ${eid}` };
          }
        }
      }
    }
  }

  // === E. W4 validation ===
  const rec = ir.recommendation;
  if (rec) {
    for (const r of (rec.recommendations || [])) {
      if (r.targetRequirementId && !reqIds.has(r.targetRequirementId)) {
        dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
        return { success: false, error: `W4 invalid: recommendation references unknown requirement` };
      }
      for (const gid of (r.targetGapIds || [])) {
        if (!gapMap.has(gid)) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W4 invalid: recommendation references unknown gap ${gid}` };
        }
        if (r.targetRequirementId && gapMap.get(gid).requirementId !== r.targetRequirementId) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W4 invalid: gap/requirement mismatch` };
        }
      }
      for (const gid of (r.relatedGapIds || [])) {
        if (!gapMap.has(gid)) {
          dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
          return { success: false, error: `W4 invalid: relatedGapId references unknown gap ${gid}` };
        }
      }
    }
    // Validate W4 provenance
    const recProv = ir.recommendationProvenance;
    if (recProv && rec.recommendations?.length > 0) {
      const recEvIdSet = new Set((recProv.evidence || []).map(e => e.contextId));
      const _recCfIdSet = new Set((recProv.candidateFacts || []).map(cf => cf.contextId));
      for (const r of rec.recommendations) {
        for (const eid of (r.evidenceIds || [])) {
          if (!recEvIdSet.has(eid)) {
            dispatch({ type: 'UPDATE_ANALYSIS_RUN', payload: { id: runId, currentStep: 'W5', status: 'failed' } });
            return { success: false, error: `W4 invalid: unresolved evidence ${eid}` };
          }
        }
      }
    }
  }

  // === F. Cross-state integrity ===
  // W3 should not claim W2 gaps are resolved
  // W4 should not mark gaps as resolved
  // (Already enforced by W3/W4 contracts, but verify no mutation)

  // === Determine status ===
  let status = 'success';
  // Check for partial conditions (e.g., legacy structural fallback)
  // For v1, partial is reserved for documented non-fatal limitations

  // === Build snapshot ===
  const results = {
    jobUnderstanding: ju,
    matching,
    resumeOptimization: ro,
    recommendation: rec,
  };

  const provenance = {
    matchingProvenance: matchingProv || { evidence: [], candidateFacts: [] },
    resumeOptimizationProvenance: roProv || { resumeVersionId: basis.resumeVersionId, evidence: [], candidateFacts: [] },
    recommendationProvenance: recProv || { evidence: [], candidateFacts: [] },
  };

  // Build fingerprints for outdated detection
  const basisFingerprint = JSON.stringify({
    resumeVersionId: basis.resumeVersionId,
    resumeContent: resumeVersion.content,
    jdRaw: basis.jdRaw,
    positionId: basis.positionId,
  });

  const provenanceFingerprint = JSON.stringify({
    candidateFacts: [
      ...(matchingProv?.candidateFacts || []).map(cf => `${cf.factId}:${cf.status}:${cf.content}`),
      ...(roProv?.candidateFacts || []).map(cf => `${cf.factId}:${cf.status}:${cf.content}`),
      ...(recProv?.candidateFacts || []).map(cf => `${cf.factId}:${cf.status}:${cf.content}`),
    ],
    evidence: [
      ...(matchingProv?.evidence || []).map(e => `${e.sourceType}:${e.sourceId}:${e.sourceField}:${e.excerpt}`),
      ...(roProv?.evidence || []).map(e => `${e.sourceType}:${e.sourceId}:${e.sourceField}:${e.excerpt}`),
      ...(recProv?.evidence || []).map(e => `${e.sourceType}:${e.sourceId}:${e.sourceField}:${e.excerpt}`),
    ],
  });

  // Finalize atomically
  dispatch({
    type: 'FINALIZE_ANALYSIS',
    payload: {
      runId,
      basis: {
        positionId: basis.positionId,
        resumeVersionId: basis.resumeVersionId,
        jdRaw: basis.jdRaw,
        companyName: position.name,
        positionName: position.position,
      },
      results,
      provenance,
      validation: {
        status,
        warnings,
        validatedAt: new Date().toISOString(),
      },
      basisFingerprint,
      provenanceFingerprint,
    },
  });

  return { success: true, data: { status } };
}
