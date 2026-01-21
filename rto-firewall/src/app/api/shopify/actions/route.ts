import { NextRequest, NextResponse } from "next/server";
import { createShopifyClient } from "@/lib/shopify";

/**
 * POST /api/shopify/actions
 * Perform actions on orders (cancel, tag, note)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      shopDomain, 
      accessToken, 
      orderId, 
      action, 
      data 
    } = body;

    if (!shopDomain || !accessToken || !orderId || !action) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const client = createShopifyClient(shopDomain, accessToken);
    let result;

    switch (action) {
      case "cancel":
        result = await client.cancelOrder(orderId, data?.reason || "fraud");
        return NextResponse.json({
          success: true,
          action: "cancelled",
          order: {
            id: result.id,
            orderNumber: result.order_number,
            status: "cancelled",
          },
        });

      case "tag":
        const tags = data?.tags || ["RTO-RISK"];
        result = await client.addOrderTags(orderId, tags);
        return NextResponse.json({
          success: true,
          action: "tagged",
          order: {
            id: result.id,
            orderNumber: result.order_number,
            tags: result.tags,
          },
        });

      case "note":
        if (!data?.note) {
          return NextResponse.json(
            { error: "Note content is required" },
            { status: 400 }
          );
        }
        result = await client.addOrderNote(orderId, data.note);
        return NextResponse.json({
          success: true,
          action: "noted",
          order: {
            id: result.id,
            orderNumber: result.order_number,
            note: result.note,
          },
        });

      case "confirm":
        // Mark as verified low-risk
        result = await client.addOrderTags(orderId, ["RTO-VERIFIED", "LOW-RISK"]);
        await client.addOrderNote(orderId, "[RTO Firewall] Order verified - low risk. Safe to ship.");
        return NextResponse.json({
          success: true,
          action: "confirmed",
          order: {
            id: result.id,
            orderNumber: result.order_number,
          },
        });

      case "flag":
        // Mark for manual review
        result = await client.addOrderTags(orderId, ["RTO-REVIEW", "MEDIUM-RISK"]);
        await client.addOrderNote(orderId, "[RTO Firewall] Order flagged for manual review.");
        return NextResponse.json({
          success: true,
          action: "flagged",
          order: {
            id: result.id,
            orderNumber: result.order_number,
          },
        });

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Order action failed:", error);
    return NextResponse.json(
      { error: "Failed to perform action" },
      { status: 500 }
    );
  }
}
