import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "TripTally — Travel & Daily Allowance Management System",
  description:
    "Claim, Track & Approve TADA securely. Local OCR bill parsing, multi-level verification, consolidated PDF & Excel packs, and finance tracking.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#050611",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050611] text-slate-100 antialiased selection:bg-violet-500/40 selection:text-white">
        {children}
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "#0f1229",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              color: "#f8fafc",
            },
          }}
        />
      </body>
    </html>
  );
}
