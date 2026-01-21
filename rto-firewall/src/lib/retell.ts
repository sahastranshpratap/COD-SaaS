/**
 * Retell AI Voice Agent Client
 * Handles AI voice calls for order verification
 * Docs: https://docs.retellai.com
 */

export interface RetellConfig {
  apiKey: string;
  agentId: string;
}

export interface CallRequest {
  orderId: number;
  orderNumber: number;
  customerPhone: string;
  customerName: string;
  orderAmount: number;
  language: "hindi" | "english";
}

export interface CallResponse {
  callId: string;
  status: "queued" | "ringing" | "in-progress" | "completed" | "failed";
  createdAt: string;
}

export interface CallResult {
  callId: string;
  orderId: number;
  status: "completed" | "failed" | "no_answer" | "busy" | "voicemail";
  duration: number;
  customerResponse: "confirmed" | "denied" | "suspicious" | "unknown";
  confidence: number;
  transcription: string;
  recordingUrl: string;
  language: string;
  endedAt: string;
}

export interface AgentConfig {
  voiceId: string;
  language: "hi-IN" | "en-IN";
  greetingMessage: string;
  confirmationScript: string;
  fallbackMessage: string;
}

// Default agent configurations for Hindi and English
export const AGENT_CONFIGS: Record<string, AgentConfig> = {
  hindi: {
    voiceId: "indian_hindi_female_1",
    language: "hi-IN",
    greetingMessage: "नमस्ते! मैं {storeName} से बोल रही हूं। क्या आपने ₹{orderAmount} का ऑर्डर प्लेस किया है?",
    confirmationScript: "धन्यवाद! आपके ऑर्डर की पुष्टि हो गई है। आपका ऑर्डर जल्द ही डिलीवर किया जाएगा।",
    fallbackMessage: "मुझे आपकी बात समझ नहीं आई। क्या आप कृपया हाँ या ना में जवाब दे सकते हैं?",
  },
  english: {
    voiceId: "indian_english_female_1",
    language: "en-IN",
    greetingMessage: "Hello! I'm calling from {storeName}. Did you place an order for ₹{orderAmount}?",
    confirmationScript: "Thank you! Your order has been confirmed. It will be delivered soon.",
    fallbackMessage: "I didn't understand that. Could you please say yes or no?",
  },
};

export class RetellClient {
  private apiKey: string;
  private agentId: string;
  private baseUrl = "https://api.retellai.com/v1";

  constructor(config: RetellConfig) {
    this.apiKey = config.apiKey;
    this.agentId = config.agentId;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Retell API Error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  /**
   * Initiate a verification call to customer
   */
  async initiateCall(request: CallRequest): Promise<CallResponse> {
    const config = AGENT_CONFIGS[request.language] || AGENT_CONFIGS.english;

    const payload = {
      agent_id: this.agentId,
      to_phone_number: this.formatPhoneNumber(request.customerPhone),
      metadata: {
        order_id: request.orderId,
        order_number: request.orderNumber,
        customer_name: request.customerName,
        order_amount: request.orderAmount,
      },
      dynamic_variables: {
        customerName: request.customerName,
        orderAmount: request.orderAmount.toLocaleString("en-IN"),
        orderNumber: request.orderNumber,
      },
      voice_settings: {
        voice_id: config.voiceId,
        language: config.language,
      },
    };

    const response = await this.request<{
      call_id: string;
      status: string;
      created_at: string;
    }>("/calls", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return {
      callId: response.call_id,
      status: response.status as CallResponse["status"],
      createdAt: response.created_at,
    };
  }

  /**
   * Get call status and result
   */
  async getCallStatus(callId: string): Promise<CallResult> {
    const response = await this.request<{
      call_id: string;
      status: string;
      duration_seconds: number;
      transcript: string;
      recording_url: string;
      analysis: {
        customer_intent: string;
        confidence: number;
      };
      metadata: {
        order_id: number;
      };
      ended_at: string;
      language: string;
    }>(`/calls/${callId}`);

    // Map Retell's customer intent to our response type
    const intentMap: Record<string, CallResult["customerResponse"]> = {
      confirmed: "confirmed",
      affirmative: "confirmed",
      yes: "confirmed",
      denied: "denied",
      negative: "denied",
      no: "denied",
      suspicious: "suspicious",
      unclear: "unknown",
    };

    return {
      callId: response.call_id,
      orderId: response.metadata.order_id,
      status: response.status as CallResult["status"],
      duration: response.duration_seconds,
      customerResponse:
        intentMap[response.analysis?.customer_intent?.toLowerCase()] || "unknown",
      confidence: response.analysis?.confidence || 0,
      transcription: response.transcript || "",
      recordingUrl: response.recording_url || "",
      language: response.language,
      endedAt: response.ended_at,
    };
  }

  /**
   * Cancel an in-progress call
   */
  async cancelCall(callId: string): Promise<void> {
    await this.request(`/calls/${callId}/cancel`, {
      method: "POST",
    });
  }

  /**
   * Format phone number to E.164 format for India
   */
  private formatPhoneNumber(phone: string): string {
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, "");

    // If already has country code
    if (cleaned.startsWith("91") && cleaned.length === 12) {
      return `+${cleaned}`;
    }

    // Add India country code
    if (cleaned.length === 10) {
      return `+91${cleaned}`;
    }

    // Return as-is if format is unknown
    return phone;
  }

  /**
   * Determine language preference based on region
   */
  static getPreferredLanguage(pincode: string): "hindi" | "english" {
    // North Indian states - prefer Hindi
    const hindiRegions = ["1", "2", "3", "4", "5"]; // Delhi, UP, MP, etc.
    const firstDigit = pincode.charAt(0);

    if (hindiRegions.includes(firstDigit)) {
      return "hindi";
    }

    return "english";
  }
}

/**
 * Create Retell client instance
 */
export function createRetellClient(apiKey: string, agentId: string): RetellClient {
  return new RetellClient({ apiKey, agentId });
}
