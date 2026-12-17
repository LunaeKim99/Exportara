const dev = process.env.NODE_ENV !== "production";
// Next injects inline bootstrap scripts, so 'unsafe-inline' is required without
// a nonce middleware. 'unsafe-eval' is only needed by the dev toolchain.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default {
  devIndicators: false,
  serverExternalPackages: ["pg"],
  transpilePackages: ["@exportara/matching"],
  async headers() {
    // HSTS is intentionally omitted: these headers are served over whatever
    // protocol the deployment uses, and HSTS must only be sent over HTTPS.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
