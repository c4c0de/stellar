import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { RefCapture } from "@/components/RefCapture";
import { LanguageProvider } from "@/components/i18n";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Stellar — See your roof power up",
  description:
    "Instant rooftop solar report for any home in India. Real satellite data, panel layout, KSEB bill savings, cost after PM Surya Ghar subsidy, and payback — in seconds.",
  openGraph: {
    title: "Stellar — See your roof power up",
    description:
      "Type your address and see your home with solar: savings, cost after subsidy, and payback.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="starfield min-h-full flex flex-col">
        <LanguageProvider>
          <RefCapture />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
