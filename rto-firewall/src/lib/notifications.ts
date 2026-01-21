/**
 * Notification Service
 * Sends alerts to merchants via email and webhooks
 */

export interface NotificationConfig {
  emailEnabled: boolean;
  emailAddress: string;
  webhookEnabled: boolean;
  webhookUrl: string;
}

export interface OrderNotification {
  orderId: number;
  orderNumber: number;
  action: "confirmed" | "cancelled" | "flagged";
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  reason: string;
  customerName: string;
  orderAmount: number;
  timestamp: string;
}

/**
 * Notification Service
 */
export class NotificationService {
  private config: NotificationConfig;

  constructor(config: NotificationConfig) {
    this.config = config;
  }

  /**
   * Send notification for order action
   */
  async notifyOrderAction(notification: OrderNotification): Promise<void> {
    const promises: Promise<void>[] = [];

    if (this.config.emailEnabled && this.config.emailAddress) {
      promises.push(this.sendEmailNotification(notification));
    }

    if (this.config.webhookEnabled && this.config.webhookUrl) {
      promises.push(this.sendWebhookNotification(notification));
    }

    await Promise.allSettled(promises);
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    notification: OrderNotification
  ): Promise<void> {
    // In production, use a service like SendGrid, Resend, or AWS SES
    console.log(`[Notification] Sending email to ${this.config.emailAddress}`);

    const subject = this.getEmailSubject(notification);
    const body = this.getEmailBody(notification);

    // Placeholder for email sending
    // await sendEmail({
    //   to: this.config.emailAddress,
    //   subject,
    //   html: body,
    // });

    console.log(`[Notification] Email sent: ${subject}`);
  }

  /**
   * Send webhook notification
   */
  private async sendWebhookNotification(
    notification: OrderNotification
  ): Promise<void> {
    console.log(`[Notification] Sending webhook to ${this.config.webhookUrl}`);

    try {
      const response = await fetch(this.config.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-RTO-Firewall-Signature": this.generateSignature(notification),
        },
        body: JSON.stringify({
          event: "order.processed",
          timestamp: notification.timestamp,
          data: notification,
        }),
      });

      if (!response.ok) {
        console.error(`[Notification] Webhook failed: ${response.status}`);
      } else {
        console.log(`[Notification] Webhook delivered successfully`);
      }
    } catch (error) {
      console.error(`[Notification] Webhook error:`, error);
    }
  }

  /**
   * Generate email subject based on action
   */
  private getEmailSubject(notification: OrderNotification): string {
    const actionEmoji: Record<string, string> = {
      cancelled: "🚫",
      flagged: "⚠️",
      confirmed: "✅",
    };

    return `${actionEmoji[notification.action]} Order #${notification.orderNumber} ${notification.action.toUpperCase()} - RTO Firewall`;
  }

  /**
   * Generate email body
   */
  private getEmailBody(notification: OrderNotification): string {
    const actionColors: Record<string, string> = {
      cancelled: "#EF4444",
      flagged: "#F59E0B",
      confirmed: "#10B981",
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #0A0F1C; color: #fff; padding: 20px; }
    .container { max-width: 500px; margin: 0 auto; background: #1A2332; border-radius: 12px; padding: 24px; }
    .header { text-align: center; padding-bottom: 20px; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .logo { font-size: 24px; font-weight: 800; }
    .highlight { color: #00FF88; }
    .status { display: inline-block; padding: 8px 16px; border-radius: 20px; font-weight: 600; margin: 16px 0; background: ${actionColors[notification.action]}22; color: ${actionColors[notification.action]}; }
    .details { margin-top: 20px; }
    .detail-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
    .label { color: #9CA3AF; }
    .value { font-weight: 600; }
    .reason { margin-top: 20px; padding: 16px; background: rgba(255,255,255,0.05); border-radius: 8px; }
    .button { display: inline-block; margin-top: 20px; padding: 12px 24px; background: #00FF88; color: #0A0F1C; border-radius: 8px; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">🛡️ RTO <span class="highlight">Firewall</span></div>
    </div>
    
    <div style="text-align: center;">
      <div class="status">${notification.action.toUpperCase()}</div>
      <h2>Order #${notification.orderNumber}</h2>
    </div>
    
    <div class="details">
      <div class="detail-row">
        <span class="label">Customer</span>
        <span class="value">${notification.customerName}</span>
      </div>
      <div class="detail-row">
        <span class="label">Amount</span>
        <span class="value">₹${notification.orderAmount.toLocaleString()}</span>
      </div>
      <div class="detail-row">
        <span class="label">Risk Score</span>
        <span class="value">${notification.riskScore}/100 (${notification.riskLevel})</span>
      </div>
      <div class="detail-row">
        <span class="label">Time</span>
        <span class="value">${new Date(notification.timestamp).toLocaleString("en-IN")}</span>
      </div>
    </div>
    
    <div class="reason">
      <strong>Reason:</strong><br>
      ${notification.reason}
    </div>
    
    <div style="text-align: center;">
      <a href="#" class="button">View in Dashboard</a>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Generate webhook signature for verification
   */
  private generateSignature(notification: OrderNotification): string {
    // In production, use HMAC with a secret
    return Buffer.from(
      JSON.stringify({
        orderId: notification.orderId,
        timestamp: notification.timestamp,
      })
    ).toString("base64");
  }
}

/**
 * Create notification service instance
 */
export function createNotificationService(
  config: NotificationConfig
): NotificationService {
  return new NotificationService(config);
}
