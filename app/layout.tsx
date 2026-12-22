import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LifeOS", template: "%s · LifeOS" },
  description: "A calm place to decide what to do next.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs before first paint so a saved light theme or collapsed sidebar never flashes the other way.
// Mirrors lib/theme.ts and Frame in components/layout/shell.tsx.
const prePaintScript = `var d=document.documentElement.dataset;d.nav=innerWidth<1024?"collapsed":"expanded";try{d.nav=localStorage.getItem("lifeos:nav")||d.nav}catch(e){}try{var t=localStorage.getItem("lifeos:theme")||"dark";if(t==="system")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";d.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={GeistSans.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: prePaintScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
