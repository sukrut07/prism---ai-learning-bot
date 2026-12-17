import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { discoveryPlugin, siteOrigin } from './seo/plugin';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'PUBLIC_SITE_URL');
  const localPort = command === 'serve' ? 5173 : 8000;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const origin = siteOrigin(env.PUBLIC_SITE_URL || (host ? `https://${host}` : `http://127.0.0.1:${localPort}`));

  return {
    server: {
      // Vercel routes /api directly, including in vercel dev.
      proxy: process.env.VERCEL ? undefined : { '/api': 'http://127.0.0.1:8765' },
      // Preserve Vite's default denials and keep local data and assessment keys private.
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/backend/**', '*.sqlite*'] },
    },
    plugins: [
      discoveryPlugin(origin),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'PRISM academic workspace',
          short_name: 'PRISM',
          description: 'Study notebooks, structured lessons and active recall.',
          lang: 'en',
          categories: ['education', 'productivity'],
          theme_color: '#f8f6ef',
          background_color: '#faf9f5',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: '/prism-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/prism-512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // Charts and the editor require an online account. Load them only on demand.
          globIgnores: ['assets/CodeEditor-*', 'assets/editor.worker-*', 'assets/ActivityChart-*', 'assets/Playgrounds-*', 'assets/Studio-*'],
          navigateFallback: '/app.html',
          navigateFallbackAllowlist: [/^\/local\/(library|practice|progress)\/?(\?|$)/],
        },
      }),
    ],
  };
});
