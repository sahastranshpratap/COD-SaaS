import { NextRequest, NextResponse } from "next/server";
import { createShopifyClient } from "@/lib/shopify";

/**
 * GET /api/shopify/orders
 * Fetch recent orders from connected Shopify store
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Get credentials from session/database
    // For demo, using query params (not for production!)
    const searchParams = request.nextUrl.searchParams;
    const shopDomain = searchParams.get("shop");
    const accessToken = searchParams.get("token");

    if (!shopDomain || !accessToken) {
      return NextResponse.json(
        { error: "Store not connected" },
        { status: 401 }
      );
    }

    const client = createShopifyClient(shopDomain, accessToken);
    const orders = await client.getOrders({ limit: 50 });

    // Filter COD orders and format response
    const codOrders = orders
      .filter((order) => client.isCODOrder(order))
      .map((order) => ({
        id: order.id,
        orderNumber: order.order_number,
        customer: order.shipping_address
          ? `${order.shipping_address.first_name} ${order.shipping_address.last_name}`
          : "Unknown",
        phone: order.phone || order.shipping_address?.phone || "N/A",
        amount: `₹${parseFloat(order.total_price).toLocaleString()}`,
        pincode: order.shipping_address?.zip || "N/A",
        status: order.fulfillment_status || "pending",
        createdAt: order.created_at,
      }));

    return NextResponse.json({
      success: true,
      orders: codOrders,
      total: codOrders.length,
    });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
