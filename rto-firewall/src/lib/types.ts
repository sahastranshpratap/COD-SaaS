/**
 * Type definitions for Shopify webhooks
 */

export interface ShopifyWebhookOrder {
  id: number;
  admin_graphql_api_id: string;
  order_number: number;
  email: string;
  phone: string;
  total_price: string;
  subtotal_price: string;
  total_tax: string;
  currency: string;
  financial_status: string;
  confirmed: boolean;
  created_at: string;
  updated_at: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
  fulfillment_status: string | null;
  name: string;
  note: string | null;
  tags: string;
  test: boolean;
  
  customer: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
    orders_count: number;
    total_spent: string;
    verified_email: boolean;
    created_at: string;
  } | null;

  billing_address: ShopifyAddress | null;
  shipping_address: ShopifyAddress | null;

  line_items: ShopifyLineItem[];
  
  payment_gateway_names: string[];
  
  shipping_lines: Array<{
    code: string;
    price: string;
    title: string;
  }>;
}

export interface ShopifyAddress {
  first_name: string;
  last_name: string;
  address1: string;
  address2: string | null;
  city: string;
  province: string;
  province_code: string;
  zip: string;
  country: string;
  country_code: string;
  phone: string;
  company: string | null;
}

export interface ShopifyLineItem {
  id: number;
  title: string;
  variant_title: string;
  quantity: number;
  price: string;
  sku: string;
  product_id: number;
  variant_id: number;
}

/**
 * RTO Risk Score Result
 */
export interface RiskAssessment {
  orderId: number;
  orderNumber: number;
  riskScore: number; // 0-100
  riskLevel: "low" | "medium" | "high";
  signals: RiskSignal[];
  recommendation: "confirm" | "flag" | "cancel";
  phone: string;
  pincode: string;
  orderValue: number;
  customerOrderCount: number;
}

export interface RiskSignal {
  signal: string;
  score: number;
  description: string;
}

/**
 * Voice Call Result
 */
export interface VoiceCallResult {
  orderId: number;
  callId: string;
  status: "completed" | "failed" | "no_answer" | "busy";
  duration: number;
  language: string;
  customerResponse: "confirmed" | "denied" | "suspicious" | "unknown";
  transcription: string;
  recordingUrl: string;
}
