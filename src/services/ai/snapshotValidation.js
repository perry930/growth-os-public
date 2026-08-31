/**
 * Snapshot Validation — Outdated detection for Feature 2A
 *
 * Pure functions only. No side effects.
 */

import { buildGenericRoleContext } from '../utils/resumeContext';

/**
 * Check if a snapshot is outdated compared to current live state.
 *
 * @param {AnalysisSnapshot} snapshot
 * @param {object} liveState - DataContext state
 * @returns {boolean}
 */
export function isSnapshotOutdated(snapshot, liveState) {
  // Layer A: Basis identity
  if (!isBasisCurrent(snapshot, liveState)) return true;

  // Layer B: Referenced provenance identity
  if (!isProvenanceCurrent(snapshot, liveState)) return true;

  return false;
}

/**
 * Layer A: Check if basis (resume, JD, position) is still current
 */
function isBasisCurrent(snapshot, liveState) {
  const { basis } = snapshot;

  // Parse stored fingerprint
  let storedBasis;
  try {
    storedBasis = JSON.parse(snapshot._basisFingerprint);
  } catch {
    return false; // Corrupted fingerprint = outdated
  }

  // Position still exists?
  const position = liveState.companies.find(c => c.id === basis.positionId);
  if (!position) return false;

  // Resume version still exists?
  const resumeVersion = liveState.resumeVersions.find(v => v.id === basis.resumeVersionId);
  if (!resumeVersion) return false;

  // Content unchanged?
  if (resumeVersion.content !== storedBasis.resumeContent) return false;

  // Mode-specific checks
  if (basis.analysisMode === 'generic-role') {
    // Generic mode: compare genericRoleContext fields
    if (storedBasis.analysisMode !== 'generic-role') return false;
    const currentContext = buildGenericRoleContext(position);
    if (JSON.stringify(currentContext) !== JSON.stringify(storedBasis.genericRoleContext)) return false;
  } else {
    // JD mode: compare jdRaw
    if (position.jdRaw !== storedBasis.jdRaw) return false;
  }

  return true;
}

/**
 * Layer B: Check if referenced provenance is still current
 */
function isProvenanceCurrent(snapshot, liveState) {
  const { provenance } = snapshot;

  // Parse stored fingerprint (validate it's not corrupted)
  try {
    JSON.parse(snapshot._provenanceFingerprint);
  } catch {
    return false; // Corrupted fingerprint = outdated
  }

  // Check referenced CandidateFacts
  const allCFs = [
    ...(provenance.matchingProvenance?.candidateFacts || []),
    ...(provenance.resumeOptimizationProvenance?.candidateFacts || []),
    ...(provenance.recommendationProvenance?.candidateFacts || []),
  ];

  for (const cf of allCFs) {
    const liveCF = liveState.candidateFacts.find(f => f.id === cf.factId);
    // Referenced fact deleted?
    if (!liveCF) return false;
    // Status changed (retracted/superseded)?
    if (liveCF.status !== cf.status) return false;
    // Content materially changed?
    if (liveCF.content !== cf.content) return false;
  }

  // Check referenced evidence
  const allEvidence = [
    ...(provenance.matchingProvenance?.evidence || []),
    ...(provenance.resumeOptimizationProvenance?.evidence || []),
    ...(provenance.recommendationProvenance?.evidence || []),
  ];

  for (const ev of allEvidence) {
    // For candidate-fact-sourced evidence, check CF status
    if (ev.sourceType === 'candidate-fact') {
      const liveCF = liveState.candidateFacts.find(f => f.id === ev.sourceId);
      if (!liveCF || liveCF.status !== 'active') return false;
    }
    // For resume/interview/knowledge/todo/growth evidence, check source exists
    // (Simplified for v1 — full source resolution can be added later)
  }

  return true;
}
