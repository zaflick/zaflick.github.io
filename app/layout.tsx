import type { Metadata, Viewport } from "next";
import { Archivo, Rethink_Sans } from "next/font/google";
import { preload } from "react-dom";
import "./globals.css";
import "./site.css";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import ThreadRail from "@/components/site/ThreadRail";
import JoinDrawer from "@/components/site/JoinDrawer";
import StickyJoin from "@/components/site/StickyJoin";
import SiteRuntime from "@/components/site/SiteRuntime";
import { asset, BASE, BRAND, CLARITY_ID, GTM_ID, IS_LIVE, SITE_URL } from "@/lib/site";

// Same families as zaflick.com. Archivo is variable in width, so the big
// headings can run wide (Davaris-style) without another font file.
// Not preloaded: the trimmed copies in public/fonts (see the end of globals.css) cover the
// site's characters and are preloaded instead; Google's full files stay as the backup.
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap", preload: false });
const body = Rethink_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Zaflick",
  description: BRAND.oneLine,
  // Prototype: kept out of search. Each page sets the same via pageMeta().
  robots: IS_LIVE ? { index: true, follow: true } : { index: false, follow: false },
  icons: {
    icon: `${BASE}/assets/zaflick-icon.png`,
    apple: `${BASE}/assets/zaflick-touch.png`,
  },
};

export const viewport: Viewport = {
  themeColor: "#F4F1EA",
  width: "device-width",
  initialScale: 1,
};

// Runs before first paint: marks JS as available, for fade-ins.
const bootScript = `document.documentElement.classList.add('js');`;

const gtmScript = (id: string) =>
  `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`;

const useGtm = IS_LIVE && GTM_ID;

// Microsoft Clarity, live only. Clarity masks typed text (like emails) by default.
const clarityScript = (id: string) =>
  `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${id}");`;
const useClarity = IS_LIVE && CLARITY_ID;

// Tag Manager (GA4, Meta Pixel, the site events bridge) and Clarity load on the visitor's
// first scroll, tap, mouse move or key press, or 8 s after load at the latest, so they never
// compete with the first paint (PageSpeed, 1 Dec 2026). Events sent before then wait in
// lib/track.ts and go out once the bridge is up.
const tagsScript = (gtm: string, clarity: string) =>
  `(function(){var done=false,ev=["scroll","wheel","pointerdown","pointermove","touchstart","keydown"],o={passive:true};function go(){if(done)return;done=true;ev.forEach(function(e){removeEventListener(e,go,o)});window.__zfTags=1;${gtm}${clarity}}ev.forEach(function(e){addEventListener(e,go,o)});function arm(){setTimeout(go,8000)}if(document.readyState==="complete")arm();else addEventListener("load",arm,{once:true});})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  preload(asset("/fonts/archivo-zf.woff2"), { as: "font", type: "font/woff2", crossOrigin: "" });
  preload(asset("/fonts/rethink-zf.woff2"), { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        {useGtm ? (
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
          </noscript>
        ) : null}
        <Header />
        <ThreadRail />
        {children}
        <Footer />
        <JoinDrawer />
        <StickyJoin />
        <SiteRuntime />
        {useGtm || useClarity ? (
          <script
            dangerouslySetInnerHTML={{
              __html: tagsScript(useGtm ? gtmScript(GTM_ID) : "", useClarity ? clarityScript(CLARITY_ID) : ""),
            }}
          />
        ) : null}
        {IS_LIVE ? null : (
          <p className="proto-badge mono" role="note">
            Prototype · forms don&apos;t send
          </p>
        )}
      </body>
    </html>
  );
}
