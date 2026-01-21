import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RTO Firewall - Stop Shipping Fake COD Orders",
  description:
    "Block high-risk COD orders before dispatch and recover 20–40% of your monthly RTO losses automatically. AI-powered fraud detection for Shopify stores.",
  keywords: "RTO, COD, fake orders, Shopify, fraud detection, India, ecommerce",
  openGraph: {
    title: "RTO Firewall - Stop Shipping Fake COD Orders",
    description:
      "Block high-risk COD orders before dispatch. Recover 20–40% of monthly RTO losses.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
