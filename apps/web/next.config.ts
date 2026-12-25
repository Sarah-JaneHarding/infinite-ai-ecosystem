import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Transpile workspace packages so Next.js can process their TypeScript source.
  transpilePackages: [
    '@infinite-ai/design-system',
    '@infinite-ai/security',
    '@infinite-ai/school-setup',
    '@infinite-ai/db',
    '@infinite-ai/orchestrator',
    '@infinite-ai/learner-client',
  ],
  // Stage 54: @infinite-ai/db and @infinite-ai/orchestrator use "type":"module" with
  // explicit .js extensions in TypeScript source imports (ESM convention). webpack's
  // extensionAlias rewrites .js → .ts when the .js file does not exist — exactly the
  // pattern those packages follow. This option is unsupported in Turbopack, which is
  // why the build script passes --webpack.
  experimental: {
    extensionAlias: {
      '.js': ['.ts', '.tsx', '.js'],
      '.mjs': ['.mts', '.mjs'],
    },
  },
  // Stage 16: full security header hardening.
  // Values are inlined here because next.config.ts is loaded by Next.js's own config
  // loader which does not do .js→.ts extension remapping for workspace packages.
  // The authoritative definitions live in packages/security/src/headers.ts; these
  // must stay in sync with them.
  // The Content-Security-Policy nonce is injected per-request by proxy.ts and is
  // not set statically here — a static CSP cannot carry a per-request nonce.
  async headers() {
    const isDev = process.env.NODE_ENV === 'development';
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          ...(isDev ? [] : [{ key: 'X-Frame-Options', value: 'DENY' }]),
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
        ],
      },
    ];
  },
};

export default nextConfig;
