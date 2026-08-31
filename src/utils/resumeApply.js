/**
 * Resume Apply — Pure deterministic utilities for applying W3 modifications
 *
 * No React. No side effects. No AI calls.
 */

// ─── Compatible Hash ─────────────────────────────────────────────────────────

/**
 * Compatible string hash matching server-side sha256 fallback semantics.
 * Used for anchor validation consistency.
 */
export function compatibleHash(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}

// ─── Find All Occurrences ───────────────────────────────────────────────────

/**
 * Find all exact occurrences of searchText in content.
 * Returns array of { index, text } sorted by index ascending.
 */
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

// ─── Resolve Anchor ──────────────────────────────────────────────────────────

/**
 * Resolve a modification anchor to absolute range in ORIGINAL content.
 * Returns null if stale/invalid.
 */
export function resolveAnchor(originalContent, anchor) {
  if (!anchor || !anchor.sourceText) return null;

  const occurrences = findAllOccurrences(originalContent, anchor.sourceText);
  if (anchor.occurrenceIndex >= occurrences.length) return null;

  const occ = occurrences[anchor.occurrenceIndex];
  const absoluteStart = occ.index;
  const absoluteEnd = absoluteStart + anchor.sourceText.length;

  // Validate exact match and hash
  const currentText = originalContent.substring(absoluteStart, absoluteEnd);
  if (currentText !== anchor.sourceText) return null;
  if (compatibleHash(currentText) !== anchor.sourceHash) return null;

  return { start: absoluteStart, end: absoluteEnd };
}

// ─── Detect Collisions ──────────────────────────────────────────────────────

/**
 * Detect overlapping ranges among resolved modifications.
 * Returns array of [idA, idB] pairs that collide.
 */
export function detectCollisions(resolvedMods) {
  const collisions = [];
  for (let i = 0; i < resolvedMods.length; i++) {
    for (let j = i + 1; j < resolvedMods.length; j++) {
      const a = resolvedMods[i];
      const b = resolvedMods[j];
      if (a.start < b.end && b.start < a.end) {
        collisions.push([a.modificationId, b.modificationId]);
      }
    }
  }
  return collisions;
}

// ─── Apply Modifications ────────────────────────────────────────────────────

/**
 * Apply accepted modifications to ORIGINAL content.
 * Returns { success, content, appliedIds, stale, collisions, errors }
 */
export function applyAcceptedModifications(originalContent, acceptedMods) {
  const resolved = [];
  const stale = [];
  const errors = [];

  // Step 1: Resolve all anchors against ORIGINAL content
  for (const mod of acceptedMods) {
    if (!mod.resumeAnchor) {
      stale.push(mod.id);
      errors.push({ id: mod.id, reason: 'missing_anchor' });
      continue;
    }

    const range = resolveAnchor(originalContent, mod.resumeAnchor);
    if (!range) {
      stale.push(mod.id);
      errors.push({ id: mod.id, reason: 'stale_anchor' });
      continue;
    }

    // Determine replacement text
    let replacementText;
    if (mod.modificationType === 'remove') {
      replacementText = '';
    } else {
      replacementText = mod.proposedText;
    }

    if (replacementText == null) {
      stale.push(mod.id);
      errors.push({ id: mod.id, reason: 'invalid_replacement' });
      continue;
    }

    resolved.push({
      modificationId: mod.id,
      start: range.start,
      end: range.end,
      replacementText,
    });
  }

  // Step 2: Detect collisions
  const collisions = detectCollisions(resolved);

  if (stale.length > 0 || collisions.length > 0) {
    return {
      success: false,
      content: null,
      appliedIds: [],
      stale,
      collisions,
      errors,
    };
  }

  // Step 3: Sort by start DESCENDING and apply to copy
  const sorted = [...resolved].sort((a, b) => b.start - a.start);
  let content = originalContent;
  for (const r of sorted) {
    content = content.substring(0, r.start) + r.replacementText + content.substring(r.end);
  }

  // appliedModificationIds in ORIGINAL document order (ascending)
  const appliedIds = [...resolved].sort((a, b) => a.start - b.start).map(r => r.modificationId);

  return {
    success: true,
    content,
    appliedIds,
    stale: [],
    collisions: [],
    errors: [],
  };
}

// ─── Generate Preview ───────────────────────────────────────────────────────

/**
 * Generate preview content from original + accepted modifications.
 * Returns { success, content, stale, collisions, errors }
 */
export function generatePreview(originalContent, acceptedMods) {
  if (!acceptedMods || acceptedMods.length === 0) {
    return { success: true, content: originalContent, stale: [], collisions: [], errors: [] };
  }
  return applyAcceptedModifications(originalContent, acceptedMods);
}
