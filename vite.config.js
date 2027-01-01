
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: "prompt",
      injectRegister: false,

      includeAssets: [
        "jalvyapar-icon-180.png",
        "jalvyapar-icon-32.png",
        "favicon.ico",
        "jalvyapar-icon.svg",
      ],

      manifest: {
        id: "/",
        name: "JalVyapar by Amrit Jal - Water Business Management",
        short_name: "JalVyapar",
        description:
          "Manage customers, deliveries, payments, invoices and water supply operations with JalVyapar.",

        start_url: "/dashboard",
        scope: "/",
        display: "standalone",
        orientation: "any",

        background_color: "#F8FAFC",
        theme_color: "#4338CA",

        categories: ["business", "productivity"],

        icons: [
          {
            src: "/jalvyapar-icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/jalvyapar-icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },

      workbox: {
        globPatterns: [
          "**/*.{js,css,html,ico,png,svg,webp,woff2}",
        ],

        // Rarely used export libraries load only when requested, not at PWA install.
        // Hashed same-origin bundles are cached after the first successful export.
        globIgnores: ["**/assets/pdf-vendor-*.js", "**/assets/spreadsheet-vendor-*.js", "**/assets/{hi,hinglish,bn,mr,ta,te,gu}-*.js"],
        runtimeCaching: [
          // Language catalogs are already lazy. Cache only languages actually visited.
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/assets\/(?:hi|hinglish|bn|mr|ta|te|gu)-[^/]+\.js$/.test(url.pathname),
            handler: "CacheFirst",
            options: {cacheName: "amritjal-language-bundles", expiration: {maxEntries: 14,maxAgeSeconds: 30 * 24 * 60 * 60}, cacheableResponse: {statuses: [200]}},
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/assets\/(?:pdf-vendor|spreadsheet-vendor)-[^/]+\.js$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "amritjal-export-bundles",
              expiration: { maxEntries: 6, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
        cleanupOutdatedCaches: true,

        // Allow larger JavaScript bundles in PWA precache.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],

  // Existing build optimization preserved.
  build: {
    // Optional: controls Vite's chunk-size warning threshold only.
    chunkSizeWarningLimit: 1000,

    rolldownOptions: {
      output: {
        codeSplitting: {
          minSize: 20000,

          groups: [
            {
              name: "react-vendor",
              test:
                /node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/,
              priority: 30,
            },
            {
              name: "supabase-vendor",
              test: /node_modules[\\/]@supabase[\\/]/,
              priority: 25,
            },
            {
              name: "pdf-vendor",
              test:
                /node_modules[\\/](jspdf|jspdf-autotable|html2canvas|html2canvas-pro)[\\/]/,
              priority: 20,
            },
            {
              name: "spreadsheet-vendor",
              test: /node_modules[\\/](xlsx|papaparse)[\\/]/,
              priority: 20,
            },
            {
              name: "qr-vendor",
              test: /node_modules[\\/]qrcode[\\/]/,
              priority: 20,
            },
            {
              name: "icons-vendor",
              test: /node_modules[\\/]lucide-react[\\/]/,
              priority: 15,
            },
            {
              name: "vendor",
              test: /node_modules[\\/]/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
});
