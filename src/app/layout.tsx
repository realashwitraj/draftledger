import type { Metadata, Viewport } from "next";
import { TotemDock } from "@/components/totem/Totem";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource/schibsted-grotesk/500.css";
import "@fontsource/schibsted-grotesk/600.css";
import "@fontsource/schibsted-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0e" },
    { media: "(prefers-color-scheme: light)", color: "#f6f0e4" },
  ],
};

export const metadata: Metadata = {
  title: "DraftLedger: Source-grounded LinkedIn studio for founders and B2B teams",
  description:
    "Open-source LinkedIn content workspace by Ashwit Raj. Turn uploaded PDFs, DOCX files, call transcripts, and URLs into verified posts, PDF carousels, and PNG infographics.",
};

const themeInitScript = `try { const saved = localStorage.getItem("draftledger-theme-v2"); document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : "dark"; } catch { document.documentElement.dataset.theme = "dark"; }`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {children}
        <TotemDock />
      </body>
    </html>
  );
}
