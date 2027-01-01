import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";

// Noto covers English, Hindi and Telugu in one matching style
const latin = Noto_Sans({
  variable: "--font-latin",
  subsets: ["latin", "devanagari"],
});

const telugu = Noto_Sans_Telugu({
  variable: "--font-telugu",
  subsets: ["telugu"],
});

export const metadata: Metadata = {
  title: "CivicVoice | Report and track local issues",
  description: "Report local problems, support your community and track civic complaints.",
};

export const viewport: Viewport = {
  themeColor: "#0f5957",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${latin.variable} ${telugu.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
