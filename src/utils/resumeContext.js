/**
 * Resume Context — Shared helpers for Feature 2A
 */

/**
 * Build GenericRoleContext from a Position/Company record.
 * Used by AnalysisRun basis, W1 generic input, Snapshot basis, and outdated detection.
 *
 * @param {object} position - Company/Position record from state.companies
 * @returns {GenericRoleContext|null}
 */
export function buildGenericRoleContext(position) {
  if (!position) return null;
  return {
    positionName: position.position || '',
    companyName: position.name || null,
    roleType: position.positionType || null,
    businessDirection: position.businessDirection || null,
    industry: position.industry || null,
  };
}
