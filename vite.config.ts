import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath, pathToFileURL} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export interface AppViteConfigOptions {
  outDir?: string;
  cacheDir?: string;
  mode?: string;
}

export function createAppViteConfig(options: AppViteConfigOptions = {}) {
  const configuredOutDir = options.outDir ?? 'dist';
  let resolvedOutDir = path.resolve(rootDir, configuredOutDir);

  return {
    ...(options.cacheDir ? {cacheDir: options.cacheDir} : {}),
    ...(options.mode ? {mode: options.mode} : {}),
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        manifest: false,
        includeAssets: [
          'favicon.ico',
          'images/logo.png',
          'staff-portal/manifest.webmanifest',
          'staff-portal/apple-touch-icon.png',
          'staff-portal/pwa-192x192.png',
          'staff-portal/pwa-512x512.png',
          'staff-portal/pwa-maskable-512x512.png',
        ],
        workbox: {
          globPatterns: [
            '**/*.{js,css,html,ico,svg,woff,woff2}',
            'images/logo.png',
            'staff-portal/*.png',
          ],
          navigateFallbackDenylist: [/^\/api\//, /^\/staff-portal\/manifest\.webmanifest$/],
          runtimeCaching: [
            {
              urlPattern: ({url}) => url.pathname.startsWith('/api/'),
              handler: 'NetworkOnly' as const,
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst' as const,
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst' as const,
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallbackAllowlist: [/^\/$/, /^\/staff-portal/, /^\/staff/],
        },
      }),
      {
        name: 'pwa-skip-hmr-send-when-disabled',
        apply: 'serve' as const,
        transformIndexHtml: {
          order: 'post' as const,
          handler(html: string) {
            if (process.env.DISABLE_HMR !== 'true') {
              return html;
            }
            return html.replace(
              /<script id="vite-plugin-pwa:register-dev-sw"[\s\S]*?<\/script>\s*/g,
              '',
            );
          },
        },
        transform(code: string, id: string) {
          if (process.env.DISABLE_HMR !== 'true') {
            return;
          }
          if (id.includes('pwa-entry-point-loaded')) {
            return code.replace(
              /import\.meta\.hot\.send\([^)]*\);?/g,
              '/* HMR disabled: dev-ready skipped */',
            );
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        configResolved(config: {build: {outDir: string}}) {
          resolvedOutDir = path.resolve(rootDir, config.build.outDir);
        },
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }
          const distDir = resolvedOutDir;
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const menuSrcPath = path.resolve(rootDir, 'src/data/menu.ts');
          if (fs.existsSync(distDir) && fs.existsSync(menuSrcPath)) {
            const mod = (await import(pathToFileURL(menuSrcPath).href)) as {
              ALL_DISHES: Array<{
                id: string;
                name: string;
                category: string;
                options: Array<{label: string; price: number; priceText?: string}>;
              }>;
            };
            const catalog = mod.ALL_DISHES.map((d) => ({
              id: d.id,
              name: d.name,
              category: d.category,
              options: d.options,
            }));
            fs.writeFileSync(
              path.resolve(distDir, 'menu-catalog.json'),
              JSON.stringify(catalog),
              'utf8',
            );
          }
        },
      },
    ],
    build: {
      outDir: configuredOutDir,
      emptyOutDir: true,
      sourcemap: false,
    },
    resolve: {
      alias: {
        '@': rootDir,
      },
      dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'motion/react',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
}

export default defineConfig(() => createAppViteConfig());
