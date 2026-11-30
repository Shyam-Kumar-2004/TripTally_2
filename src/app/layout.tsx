import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "TripTally — Travel. Claim. Track. All in One Place.",
  description:
    "TripTally automates your travel and daily allowance (TADA) process — from receipt capture and local OCR extraction to multi-level approvals, analytics, and payment closure.",
  keywords: [
    "TripTally",
    "TADA",
    "Travel and Daily Allowance",
    "Employee Expense Management",
    "Reimbursement Automation",
    "Local OCR Receipt Scanning",
  ],
  openGraph: {
    title: "TripTally — Enterprise Travel & Daily Allowance Platform",
    description:
      "Automate employee travel claims, receipt OCR, multi-level verification, PDF/Excel packs, and finance tracking in one unified platform.",
    type: "website",
    siteName: "TripTally",
  },
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDF7FC" },
    { media: "(prefers-color-scheme: dark)", color: "#1B4965" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`light ${plusJakarta.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen font-sans antialiased selection:bg-[#62B6CB]/35 selection:text-[#1B4965] dark:selection:text-[#CAE9FF]">
        <ThemeProvider>
          {children}
          <Toaster position="top-right" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
