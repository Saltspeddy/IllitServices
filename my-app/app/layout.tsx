import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "./globals.css";

// Loads Inter and exposes it as the CSS variable --font-inter,
// which globals.css maps to Tailwind's font-sans.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// Sets the browser tab title and the description search engines show.
export const metadata: Metadata = {
  title: "Illit Services | Electronics repair",
  description: "Track your device repair, chat with your engineer and pay online.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}