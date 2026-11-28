import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { LenisProvider } from "@/components/motion/lenis-provider";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://freshround.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Freshround: Get hired by startups that just raised",
    template: "%s | Freshround",
  },
  description:
    "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Freshround: Get hired by startups that just raised",
    description:
      "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
    type: "website",
    url: siteUrl,
    siteName: "Freshround",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Freshround: Get hired by startups that just raised",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Freshround: Get hired by startups that just raised",
    description:
      "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} antialiased`}
    >
      <body className="min-h-[100dvh] flex flex-col bg-[var(--paper)] text-[var(--ink)]">
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
