import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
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

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://freshround.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Freshround: Get hired by startups that just raised",
    template: "%s | Freshround",
  },
  description:
    "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
  openGraph: {
    title: "Freshround: Get hired by startups that just raised",
    description:
      "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
    type: "website",
    url: siteUrl,
    siteName: "Freshround",
  },
  twitter: {
    card: "summary_large_image",
    title: "Freshround: Get hired by startups that just raised",
    description:
      "Daily matches with freshly funded startups, the founder's email, and a cold email written for you. From $12/month.",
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
      className={`${instrumentSerif.variable} ${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var c=localStorage.getItem("color-scheme");if(c==="light"||c==="dark"){document.querySelector('meta[name="color-scheme"]').content=c;}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text)]">
        {children}
      </body>
    </html>
  );
}
