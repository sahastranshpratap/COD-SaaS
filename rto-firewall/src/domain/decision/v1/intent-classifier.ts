/**
 * RTO Firewall V1 Decision Engine - Layer 2: Intent Classifier
 *
 * PURPOSE: Map raw DTMF input + call outcome to canonical customer intent.
 *
 * CRITICAL RULES:
 * - ONLY DTMF keypad input is analyzed (no tone, no speech, no inference)
 * - Canonical mapping is FIXED and VERSIONED
 * - All ambiguity maps to NO_INTENT
 */

import {
  CustomerIntent,
  DTMFSequence,
  VerificationAttemptStatus,
  IntentResult,
  VerificationInput,
} from "../types";

// ============================================================
// CANONICAL DTMF MAPPING (V1 - LOCKED)
// ============================================================

/**
 * DTMF sequence to intent mapping.
 * This mapping is IMMUTABLE for V1.
 */
const DTMF_INTENT_MAP: Record<string, CustomerIntent> = {
  "1,1": CustomerIntent.STRONG_CONFIRM,  // Press 1, then 1 again
  "1,2": CustomerIntent.WEAK_CONFIRM,    // Press 1, then 2
  "2": CustomerIntent.EXPLICIT_DENIAL,   // Press 2
  "3": CustomerIntent.EXPLICIT_CANCEL,   // Press 3
};

// ============================================================
// INTENT CLASSIFIER
// ============================================================

/**
 * Classify customer intent from verification input.
 * This is a PURE FUNCTION - same inputs always produce same outputs.
 */
export function classifyIntent(input: VerificationInput): IntentResult {
  const { dtmf_sequence, call_status, attempt_number } = input;

  // Determine attempt status from call outcome
  let attempt_status: VerificationAttemptStatus;

  if (call_status === "failed" || call_status === "busy" || call_status === "no_answer") {
    attempt_status = VerificationAttemptStatus.UNREACHABLE;
    return {
      intent: CustomerIntent.NO_INTENT,
      dtmf_sequence,
      attempt_status,
      attempt_number,
    };
  }

  // Call connected - check DTMF input
  if (!dtmf_sequence || dtmf_sequence.length === 0) {
    attempt_status = VerificationAttemptStatus.NO_INPUT;
    return {
      intent: CustomerIntent.NO_INTENT,
      dtmf_sequence: [],
      attempt_status,
      attempt_number,
    };
  }

  // Normalize and lookup
  const normalizedSequence = normalizeDTMF(dtmf_sequence);
  const key = normalizedSequence.join(",");
  const intent = DTMF_INTENT_MAP[key];

  if (intent) {
    attempt_status = VerificationAttemptStatus.ATTEMPTED;
    return {
      intent,
      dtmf_sequence: normalizedSequence,
      attempt_status,
      attempt_number,
    };
  }

  // Unknown or partial sequence
  attempt_status = VerificationAttemptStatus.PARTIAL_INPUT;
  return {
    intent: CustomerIntent.NO_INTENT,
    dtmf_sequence: normalizedSequence,
    attempt_status,
    attempt_number,
  };
}

/**
 * Normalize DTMF sequence (trim, clean, validate)
 */
function normalizeDTMF(sequence: DTMFSequence): DTMFSequence {
  return sequence
    .map((digit) => digit.trim())
    .filter((digit) => /^[0-9*#]$/.test(digit));
}

/**
 * Check if intent is a confirm (strong or weak)
 */
export function isConfirmIntent(intent: CustomerIntent): boolean {
  return (
    intent === CustomerIntent.STRONG_CONFIRM ||
    intent === CustomerIntent.WEAK_CONFIRM
  );
}

/**
 * Check if intent is an explicit cancellation
 */
export function isCancelIntent(intent: CustomerIntent): boolean {
  return (
    intent === CustomerIntent.EXPLICIT_DENIAL ||
    intent === CustomerIntent.EXPLICIT_CANCEL
  );
}

/**
 * Check if intent is ambiguous (requires human review)
 */
export function isAmbiguousIntent(intent: CustomerIntent): boolean {
  return (
    intent === CustomerIntent.WEAK_CONFIRM ||
    intent === CustomerIntent.NO_INTENT
  );
}
