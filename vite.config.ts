import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Puts the script and the styles into index.html, so the page is one file. */
function singleFile(): Plugin {
  return {
    name: "single-file",
    enforce: "post",
    generateBundle(_options, bundle) {
      const page = bundle["index.html"];
      if (page?.type !== "asset") throw new Error("index.html is not built");
      let html = String(page.source);
      for (const file of Object.values(bundle)) {
        if (file === page) continue;
        const inlined = inlineFile(html, file.fileName, textOf(file));
        if (inlined === html)
          throw new Error(`Not in one file: ${file.fileName}`);
        html = inlined;
        delete bundle[file.fileName];
      }
      page.source = html;
    },
  };
}

type BundleFile =
  | { type: "chunk"; code: string }
  | { type: "asset"; source: string | Uint8Array };

function textOf(file: BundleFile): string {
  return file.type === "chunk" ? file.code : String(file.source);
}

/** Replaces the tag that loads the file. */
function inlineFile(html: string, fileName: string, text: string): string {
  const tag = new RegExp(
    `<script[^>]*src="[^"]*${fileName}"></script>|<link[^>]*href="[^"]*${fileName}">`,
  );
  return html.replace(tag, (found) =>
    found.startsWith("<script")
      ? `<script type="module">${text.replaceAll("</script", "<\\/script")}</script>`
      : `<style>${text}</style>`,
  );
}

/** The page contains the code of Preact, so it must also contain its license. */
function preactLicense(): Plugin {
  const license = readFileSync("node_modules/preact/LICENSE", "utf8");
  return {
    name: "preact-license",
    transformIndexHtml: (html) => `${html}<!-- Preact\n${license}-->\n`,
  };
}

export default defineConfig({
  plugins: [preactLicense(), singleFile()],
  // The kernel becomes text in the script, so the page needs no other file.
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, modulePreload: false },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    testTimeout: 60000,
    coverage: { include: ["src/**/*.{ts,tsx}"] },
  },
});
