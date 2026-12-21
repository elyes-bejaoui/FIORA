/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  agentRules: false,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['libsql'],
  // Lus au démarrage par prepareDb() : à envoyer avec le site sur Vercel.
  outputFileTracingIncludes: { '/**': ['./server/src/**'] },
  outputFileTracingExcludes: { '/**': ['./server/data/**', './server/uploads/**', './server/.env', './client/**', './public/**', './docs/**'] },
  // En développement : ouvrir le site depuis le téléphone (même Wi-Fi).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
};
