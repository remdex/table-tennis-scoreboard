// @ts-check
import { defineConfig } from "astro/config";

import tailwindcss from "@tailwindcss/vite";

import solidJs from "@astrojs/solid-js";

const isTasmotaBuild = process.env.TASMOTA_BUILD === "1";
const basePath = process.env.BASE_PATH || "/";

// https://astro.build/config
export default defineConfig({
  base: basePath,
  build: isTasmotaBuild ? { inlineStylesheets: "always" } : undefined,
  vite: {
    plugins: [
      // @ts-ignore
      tailwindcss(),
      ...(isTasmotaBuild
        ? [
            {
              name: "tasmota-stable-client-filenames",
              config(_config, { isSsrBuild }) {
                if (isSsrBuild) return;
                return {
                  build: {
                    rollupOptions: {
                      output: {
                        entryFileNames: "_astro/[name].js",
                        chunkFileNames: "_astro/[name].js",
                        assetFileNames: "_astro/[name][extname]",
                      },
                    },
                  },
                };
              },
            },
          ]
        : []),
    ],
  },

  integrations: [solidJs({ devtools: !isTasmotaBuild })],
});
