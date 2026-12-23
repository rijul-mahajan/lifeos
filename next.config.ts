import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// Only LifeOS's own files may load, and nothing can be sent elsewhere. When connecting Supabase, add its
// address to connect-src: https://<project>.supabase.co and wss://<project>.supabase.co.
const policy = [
  "default-src 'self'",
  // Next.js starts its static pages with inline scripts. React's development tools also need eval.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: policy },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  }],
};

export default config;
