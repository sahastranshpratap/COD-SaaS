/**
 * Shopify API Client
 * Handles all Shopify Admin API interactions
 */

export interface ShopifyConfig {
  shopDomain: string;
  accessToken: string;
}

export interface ShopifyOrder {
  id: number;
  order_number: number;
  email: string;
  phone: string;
  total_price: string;
  currency: string;
  financial_status: string;
  fulfillment_status: string | null;
  created_at: string;
  shipping_address: {
    first_name: string;
    last_name: string;
    address1: string;
    city: string;
    province: string;
    zip: string;
    country: string;
    phone: string;
  };
  line_items: Array<{
    id: number;
    title: string;
    quantity: number;
    price: string;
  }>;
  tags: string;
  note: string | null;
  payment_gateway_names: string[];
}

export class ShopifyClient {
  private shopDomain: string;
  private accessToken: string;
  private apiVersion = "2024-01";

  constructor(config: ShopifyConfig) {
    this.shopDomain = config.shopDomain.replace(/https?:\/\//, "").replace(/\/$/, "");
    this.accessToken = config.accessToken;
  }

  private get baseUrl(): string {
    return `https://${this.shopDomain}/admin/api/${this.apiVersion}`;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": this.accessToken,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Shopify API Error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  /**
   * Get a single order by ID
   */
  async getOrder(orderId: number): Promise<ShopifyOrder> {
    const data = await this.request<{ order: ShopifyOrder }>(`/orders/${orderId}.json`);
    return data.order;
  }

  /**
   * Get recent orders (COD only option)
   */
  async getOrders(options: { 
    limit?: number; 
    status?: string;
    financial_status?: string;
  } = {}): Promise<ShopifyOrder[]> {
    const params = new URLSearchParams();
    params.set("limit", String(options.limit || 50));
    if (options.status) params.set("status", options.status);
    if (options.financial_status) params.set("financial_status", options.financial_status);

    const data = await this.request<{ orders: ShopifyOrder[] }>(`/orders.json?${params}`);
    return data.orders;
  }

  /**
   * Cancel an order
   */
  async cancelOrder(orderId: number, reason: string = "fraud"): Promise<ShopifyOrder> {
    const data = await this.request<{ order: ShopifyOrder }>(
      `/orders/${orderId}/cancel.json`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      }
    );
    return data.order;
  }

  /**
   * Add tags to an order
   */
  async addOrderTags(orderId: number, tags: string[]): Promise<ShopifyOrder> {
    // First get existing tags
    const order = await this.getOrder(orderId);
    const existingTags = order.tags ? order.tags.split(", ") : [];
    const allTags = [...new Set([...existingTags, ...tags])];

    const data = await this.request<{ order: ShopifyOrder }>(
      `/orders/${orderId}.json`,
      {
        method: "PUT",
        body: JSON.stringify({
          order: { id: orderId, tags: allTags.join(", ") },
        }),
      }
    );
    return data.order;
  }

  /**
   * Add a note to an order
   */
  async addOrderNote(orderId: number, note: string): Promise<ShopifyOrder> {
    const data = await this.request<{ order: ShopifyOrder }>(
      `/orders/${orderId}.json`,
      {
        method: "PUT",
        body: JSON.stringify({
          order: { id: orderId, note },
        }),
      }
    );
    return data.order;
  }

  /**
   * Check if order is COD (Cash on Delivery)
   */
  isCODOrder(order: ShopifyOrder): boolean {
    const codGateways = ["cash on delivery", "cod", "cash_on_delivery", "manual"];
    return order.payment_gateway_names.some((gateway) =>
      codGateways.includes(gateway.toLowerCase())
    );
  }

  /**
   * Verify store connection
   */
  async verifyConnection(): Promise<{ shop: { name: string; email: string } }> {
    return this.request<{ shop: { name: string; email: string } }>("/shop.json");
  }
}

/**
 * Create Shopify client from stored credentials
 */
export function createShopifyClient(shopDomain: string, accessToken: string): ShopifyClient {
  return new ShopifyClient({ shopDomain, accessToken });
}
