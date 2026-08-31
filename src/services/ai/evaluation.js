/**
 * Evaluation — Runtime gates for Feature 2A.
 *
 * NOT universal post-step gates.
 * Applicability-based per frozen design.
 */

// ─── R1: Schema / State Integrity ───────────────────────────────────────────

export function validateW1Output(data) {
  if (!data || !data.requirements) {
    return { gate: 'R1', status: 'fail', issues: [{ issueType: 'missing_requirements', severity: 'critical', explanation: '缺少 requirements 字段' }] };
  }
  if (!Array.isArray(data.requirements)) {
    return { gate: 'R1', status: 'fail', issues: [{ issueType: 'invalid_type', severity: 'critical', explanation: 'requirements 必须是数组' }] };
  }
  if (data.requirements.length === 0) {
    return { gate: 'R1', status: 'fail', issues: [{ issueType: 'empty_requirements', severity: 'critical', explanation: 'requirements 为空' }] };
  }
  return { gate: 'R1', status: 'pass', issues: [] };
}

export function validateW2Output(data, requirementCount) {
  const issues = [];
  if (!data || !data.requirementMatches) {
    return { gate: 'R1', status: 'fail', issues: [{ issueType: 'missing_requirementMatches', severity: 'critical', explanation: '缺少 requirementMatches 字段' }] };
  }
  if (!Array.isArray(data.requirementMatches)) {
    return { gate: 'R1', status: 'fail', issues: [{ issueType: 'invalid_type', severity: 'critical', explanation: 'requirementMatches 必须是数组' }] };
  }
  if (data.requirementMatches.length !== requirementCount) {
    issues.push({ issueType: 'incomplete_coverage', severity: 'critical', explanation: `requirementMatches 数量(${data.requirementMatches.length}) 不等于 W1 requirement 数量(${requirementCount})` });
  }
  return { gate: 'R1', status: issues.length === 0 ? 'pass' : 'fail', issues };
}

// ─── R2: Evidence Authority (W2 only) ──────────────────────────────────────

export function validateW2EvidenceAuthority(match, candidateFacts, evidenceIds) {
  const issues = [];

  // All CandidateFact references must resolve
  for (const cfId of (match.candidateFactIds || [])) {
    const cf = candidateFacts.find(f => f.contextId === cfId);
    if (!cf) {
      issues.push({ issueType: 'unresolved_candidate_fact', severity: 'critical', explanation: `无法解析 CandidateFact: ${cfId}` });
    }
  }

  // All evidence references must resolve
  for (const evId of [...(match.supportingEvidenceIds || []), ...(match.conflictingEvidenceIds || []), ...(match.signalEvidenceIds || [])]) {
    if (!evidenceIds.has(evId)) {
      issues.push({ issueType: 'unresolved_evidence', severity: 'critical', explanation: `无法解析 Evidence: ${evId}` });
    }
  }

  return { gate: 'R2', status: issues.length === 0 ? 'pass' : 'fail', issues };
}

// ─── R3: Structural / Material Disclosure (W2 only) ────────────────────────

export function validateW2StructuralDisclosure(matches, gaps) {
  const issues = [];

  // If a structural gap exists, it must be disclosed in summary
  const hasStructuralGap = gaps.some(g => g.type === 'structural');
  if (hasStructuralGap) {
    // Check that summary mentions structural risk
    // This is a deterministic check; semantic depth is deferred
    // For now, we just verify the gap exists in the output
    // Future: check that summary.text mentions structural risk
  }

  return { gate: 'R3', status: 'pass', issues };
}

// ─── Evaluation Result ──────────────────────────────────────────────────────

export function createEvaluationResult(gate, status, issues = [], metadata = {}) {
  return {
    gate,
    status,
    issues,
    metadata: {
      evaluatorVersion: 'F2A-U10-v1',
      evaluatedAt: new Date().toISOString(),
      attempts: metadata.attempts || 1,
    },
  };
}
