import type { Metadata, Viewport } from "next";
import { EdgeTint } from "@/components/flight/EdgeTint";
import { TotemDock } from "@/components/totem/Totem";
import { SITE_CONFIG } from "@/lib/site-config";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import "./flight.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#061427" },
    { media: "(prefers-color-scheme: light)", color: "#93cfec" },
  ],
};

const title = "DraftLedger: write, review and publish LinkedIn posts in one place";
const description =
  "One studio for LinkedIn. Generate posts, carousels and infographics, review every line, then schedule and publish through LinkedIn's official API. Free and open source.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title,
  description,
  openGraph: { title, description, siteName: SITE_CONFIG.name, type: "website", images: [SITE_CONFIG.shareImage] },
  twitter: { card: "summary_large_image" },
};

// Runs before the first paint: the saved theme, whether the page may move at all, and (for iPhones, see flight.css) whether it has been scrolled.
const themeInitScript = `{ const root = document.documentElement; let saved; try { saved = localStorage.getItem("draftledger-theme-v2"); } catch {} root.dataset.theme = saved === "dark" ? "dark" : "light"; root.dataset.motion = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGLRenderingContext ? "still" : "full"; addEventListener("scroll", () => root.toggleAttribute("data-scrolled", scrollY > 4), { passive: true }); }`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {children}
        <TotemDock />
        <EdgeTint />
      </body>
    </html>
  );
}
