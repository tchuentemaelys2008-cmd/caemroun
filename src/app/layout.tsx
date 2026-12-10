import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const ogImage = s.site_og_image ? [{ url: absoluteUrl(s.site_og_image) }] : undefined;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${SITE_NAME} — Billetterie en ligne au Cameroun`, template: `%s | ${SITE_NAME}` },
    description: s.site_description,
    keywords: s.site_keywords.split(",").map((k) => k.trim()).filter(Boolean),
    applicationName: SITE_NAME,
    openGraph: { type: "website", locale: "fr_FR", siteName: SITE_NAME, images: ogImage },
    twitter: { card: "summary_large_image", images: ogImage?.map((i) => i.url) },
    robots: { index: true, follow: true },
    verification: s.google_verification ? { google: s.google_verification } : undefined,
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#DC3330",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("tk-theme");if(t==="bordeaux")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Raleway:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
