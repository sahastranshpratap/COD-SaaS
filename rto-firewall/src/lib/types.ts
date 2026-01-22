/**
 * Shopify Webhook Payload Types
 */
export interface ShopifyWebhookOrder {
  id: number;
  order_number: number;
  email: string;
  phone: string | null;
  total_price: string;
  currency: string;
  financial_status: string;
  created_at: string;
  customer: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    phone: string | null;
    orders_count: number;
    verified_email: boolean;
  } | null;
  shipping_address: {
    first_name: string;
    last_name: string;
    address1: string;
    city: string;
    zip: string;
    country: string;
    phone: string | null;
  } | null;
  payment_gateway_names: string[];
}

export interface RiskSignal {
  signal: string;
  score: number;
  description: string;
}

export interface RiskAssessment {
  orderId: number;
  orderNumber: number;
  riskScore: number;
  riskLevel: RiskLevel;
  signals: RiskSignal[]; // Keep rich signals for internal logic
  recommendation: OrderDecision;
  phone: string;
  pincode: string;
  orderValue: number;
  customerOrderCount: number;
}

/**
 * Firestore Schema Models
 */

// Enums
export enum RiskLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

export enum OrderDecision {
  SHIP = "SHIP",
  HOLD = "HOLD",
  DONT_SHIP = "DONT_SHIP",
}

export enum EventType {
  ORDER_RECEIVED = "ORDER_RECEIVED",
  ORDER_SHIP_APPROVED = "ORDER_SHIP_APPROVED",
  ORDER_HIGH_RISK_CANCEL = "ORDER_HIGH_RISK_CANCEL",
  ORDER_REQUIRES_VERIFICATION = "ORDER_REQUIRES_VERIFICATION",
}

export interface RiskThresholds {
  highRiskThreshold: number; // e.g., 75
  mediumRiskThreshold: number; // e.g., 40
  maxOrderValue: number; // e.g., 5000
}

// Collections
export interface Merchant {
  id?: string; // Auto-generated
  email: string;
  created_at: FirebaseFirestore.Timestamp;
}

export interface Store {
  id?: string; // Auto-generated
  merchant_id: string;
  domain: string; // e.g., "my-shop.myshopify.com"
  shopify_access_token: string; // Encrypted
  webhook_secret: string;
  risk_settings: RiskThresholds;
  created_at: FirebaseFirestore.Timestamp;
}

export interface Order {
  id?: string; // format: "{shopify_order_id}_{store_id}"
  store_id: string;
  shopify_id: number;
  order_number: number;
  amount: number;
  currency: string;
  phone: string;
  pincode: string;
  customer_name: string;

  // Risk Analysis
  risk_score: number;
  risk_level: RiskLevel;
  risk_signals: string[]; // Descriptions of signals
  decision: OrderDecision;

  status: "PENDING" | "PROCESSED" | "FINALIZED";
  created_at: FirebaseFirestore.Timestamp;
  updated_at: FirebaseFirestore.Timestamp;
}

export interface CallLog {
  id?: string; // Auto-generated
  order_id: string;
  store_id: string;
  status: "initiated" | "completed" | "failed";
  outcome: "confirmed" | "denied" | "suspicious" | "unknown" | "pending";
  duration: number; // seconds
  recording_url?: string;
  created_at: FirebaseFirestore.Timestamp;
}

export interface AutomationEvent {
  id?: string; // Auto-generated
  type: EventType;
  store_id: string;
  order_id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: Record<string, any>; // JSON payload for n8n
  processed: boolean; // Managed by n8n or internal ack
  created_at: FirebaseFirestore.Timestamp;
}
