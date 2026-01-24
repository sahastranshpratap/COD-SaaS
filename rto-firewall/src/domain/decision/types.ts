/**
 * RTO Firewall V1 Decision Engine - Domain Types
 * 
 * CRITICAL: These types define the AUTHORITATIVE decision system.
 * - All decisions are deterministic
 * - All logic is versioned (V1)
 * - No inference, no ML, no "smart guesses"
 */

// ============================================================
// DECISION VERSION
// ============================================================

export const DECISION_VERSION = "V1" as const;
export type DecisionVersion = typeof DECISION_VERSION;

// ============================================================
// LAYER 1: VERIFICATION REQUIREMENT LEVEL (VRL)
// ============================================================

/**
 * VRL determines the verification requirement for an order.
 * VRL NEVER cancels orders - it only controls verification behavior.
 */
export enum VRL {
  VRL_0 = "VRL-0", // Very low risk - no verification needed
  VRL_1 = "VRL-1", // Low risk - optional verification
  VRL_2 = "VRL-2", // Medium risk - verification required
  VRL_3 = "VRL-3", // High risk - verification required + extra attempts
}

/**
 * VRL Evaluation Result
 */
export interface VRLResult {
  vrl: VRL;
  requires_verification: boolean;
  max_attempts: number;
  facts: VRLFacts;
}

/**
 * Objective facts used to compute VRL
 */
export interface VRLFacts {
  is_cod: boolean;
  order_value: number;
  is_first_time_buyer: boolean;
  pincode_rto_rate: number; // Store-specific historical RTO rate for this pincode
  failed_verification_attempts_from_phone: number;
}

// ============================================================
// LAYER 2: CUSTOMER INTENT (DTMF ONLY)
// ============================================================

/**
 * Canonical customer intent derived from DTMF input.
 * No tone analysis, no inference, no "smart guesses".
 */
export enum CustomerIntent {
  STRONG_CONFIRM = "STRONG_CONFIRM",   // [1, 1] pressed
  WEAK_CONFIRM = "WEAK_CONFIRM",       // [1, 2] pressed
  EXPLICIT_DENIAL = "EXPLICIT_DENIAL", // [2] pressed
  EXPLICIT_CANCEL = "EXPLICIT_CANCEL", // [3] pressed
  NO_INTENT = "NO_INTENT",             // No input / timeout / unreachable
}

/**
 * Raw DTMF sequence from voice provider
 */
export type DTMFSequence = string[];

/**
 * Verification attempt status (call outcome)
 */
export enum VerificationAttemptStatus {
  ATTEMPTED = "ATTEMPTED",       // Call connected, customer responded
  UNREACHABLE = "UNREACHABLE",   // Could not connect
  NO_INPUT = "NO_INPUT",         // Connected but no DTMF input
  PARTIAL_INPUT = "PARTIAL_INPUT", // Incomplete DTMF sequence
}

/**
 * Intent classification result
 */
export interface IntentResult {
  intent: CustomerIntent;
  dtmf_sequence: DTMFSequence;
  attempt_status: VerificationAttemptStatus;
  attempt_number: number;
}

// ============================================================
// LAYER 3: FINAL DECISION
// ============================================================

/**
 * Final decision for an order.
 * CRITICAL SAFETY RULE: NO_INTENT or UNREACHABLE must NEVER result in CANCEL.
 */
export enum FinalDecision {
  SHIP = "SHIP",     // Order is safe to ship
  CANCEL = "CANCEL", // Customer explicitly requested cancellation
  HOLD = "HOLD",     // Requires human review
}

/**
 * Decision reason (human-readable explanation)
 */
export type DecisionReason = string;

// ============================================================
// AUDIT TRAIL
// ============================================================

/**
 * Immutable audit record for every decision.
 * This is the source of truth for legal and operational accountability.
 */
export interface DecisionAuditRecord {
  // Identification
  tenant_id: string;
  store_id: string;
  order_id: string;
  shopify_order_id: number;
  order_number: number;

  // Decision
  decision_version: DecisionVersion;
  vrl: VRL;
  intent: CustomerIntent | null; // null if verification was not required
  decision: FinalDecision;
  decision_reason: DecisionReason;

  // Facts (immutable snapshot)
  facts: {
    vrl_facts: VRLFacts;
    intent_facts: IntentResult | null;
  };

  // Metadata
  created_at: Date;
  processing_time_ms: number;
}

// ============================================================
// ORDER CONTEXT (INPUT TO DECISION ENGINE)
// ============================================================

/**
 * Order context passed to the decision engine.
 * This is the "objective truth" about the order at decision time.
 */
export interface OrderContext {
  tenant_id: string;
  store_id: string;
  order_id: string;
  shopify_order_id: number;
  order_number: number;

  // Order details
  total_price: number;
  currency: string;
  payment_method: "COD" | "PREPAID";

  // Customer details
  customer_phone: string;
  customer_email: string | null;
  is_first_time_buyer: boolean;

  // Shipping details
  shipping_pincode: string;

  // Store-specific data
  pincode_rto_rate: number; // Historical RTO rate for this pincode in this store
  failed_verification_attempts: number; // Past failed attempts from this phone
}

// ============================================================
// VERIFICATION INPUT (FROM VOICE PROVIDER)
// ============================================================

/**
 * Raw verification result from voice provider.
 * Voice provider is a "dumb pipe" - backend interprets this.
 */
export interface VerificationInput {
  call_id: string;
  order_id: string;
  attempt_number: number;
  call_status: "connected" | "failed" | "busy" | "no_answer";
  dtmf_sequence: DTMFSequence;
  call_duration_seconds: number;
}

// ============================================================
// TENANT CONFIGURATION
// ============================================================

/**
 * Tenant-specific thresholds and settings.
 * Every decision is scoped by tenant configuration.
 */
export interface TenantConfig {
  tenant_id: string;
  store_id: string;

  // VRL Thresholds
  vrl_0_max_order_value: number; // Orders below this with good signals = VRL-0
  vrl_3_min_order_value: number; // Orders above this = at least VRL-2/VRL-3

  // Auto-ship threshold
  auto_ship_max_value: number; // VRL-0 orders below this can auto-ship without verification

  // Attempt limits
  max_verification_attempts: number; // Default: 2 for VRL-3
}

// ============================================================
// DECISION ENGINE OUTPUT
// ============================================================

/**
 * Complete output from the decision engine.
 */
export interface DecisionOutput {
  decision: FinalDecision;
  decision_reason: DecisionReason;
  audit_record: DecisionAuditRecord;
}
