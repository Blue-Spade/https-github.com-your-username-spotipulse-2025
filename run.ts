import { compile } from "tailwindcss";
import { Glob } from "bun";
import path from "path";

const rootDir = import.meta.dir;
const distDir = path.join(rootDir, "dist");

export async function buildApp() {
  const buildResult = await Bun.build({
    entrypoints: [path.join(rootDir, "src", "main.tsx")],
    outdir: distDir,
    minify: true,
    naming: "[name].[ext]",
  });

  if (!buildResult.success) {
    for (const log of buildResult.logs) {
      console.error(log);
    }
    throw new Error("Bun.build failed");
  }

  // Compile Tailwind CSS v4 in pure JS (avoids native .node addons blocked by Windows App Control)
  const indexCss = await Bun.file(path.join(rootDir, "src", "index.css")).text();
  const tailwindCssPath = path.join(rootDir, "node_modules", "tailwindcss", "index.css");
  const tailwindCss = await Bun.file(tailwindCssPath).text();

  const compiler = await compile(indexCss, {
    base: path.join(rootDir, "src"),
    loadStylesheet: async (id: string, base: string) => {
      if (id === "tailwindcss") {
        return {
          path: tailwindCssPath,
          base: path.dirname(tailwindCssPath),
          content: tailwindCss,
        };
      }
      const resolved = path.resolve(base, id);
      return {
        path: resolved,
        base: path.dirname(resolved),
        content: await Bun.file(resolved).text(),
      };
    },
  });

  const candidates = new Set<string>();
  const patterns = ["src/**/*.ts", "src/**/*.tsx", "src/**/*.js", "src/**/*.jsx", "index.html"];
  for (const pattern of patterns) {
    const glob = new Glob(pattern);
    for await (const file of glob.scan({ cwd: rootDir })) {
      const text = await Bun.file(path.join(rootDir, file)).text();
      for (const raw of text.split(/[\s"'`<>{};,]+/)) {
        const token = raw.replace(/^[:.,;!?()]+|[:.,;!?()]+$/g, "");
        if (token.length > 0 && token.length < 160) {
          candidates.add(token);
        }
      }
    }
  }

  const compiledCss = compiler.build(Array.from(candidates));
  await Bun.write(path.join(distDir, "main.css"), compiledCss);

  const rawHtml = await Bun.file(path.join(rootDir, "index.html")).text();
  const distHtml = rawHtml.replace(
    '<script type="module" src="/src/main.tsx"></script>',
    '    <link rel="stylesheet" href="./main.css" />\n    <script type="module" src="./main.js"></script>'
  );
  await Bun.write(path.join(distDir, "index.html"), distHtml);

  // Also emit a 100% self-contained single-file HTML (IIFE format works directly on file:// URLs with no CORS issues)
  const iifeResult = await Bun.build({
    entrypoints: [path.join(rootDir, "src", "main.tsx")],
    minify: true,
    format: "iife",
  });
  const iifeJsOutput = iifeResult.outputs.find((o) => o.path.endsWith(".js"));
  if (iifeResult.success && iifeJsOutput) {
    const safeCss = compiledCss.replace(/<\/style/gi, "<\\/style");
    const safeJs = (await iifeJsOutput.text()).replace(/<\/script/gi, "<\\/script");
    const standaloneHtml = rawHtml
      .replace(
        '<script type="module" src="/src/main.tsx"></script>',
        () => `<style>${safeCss}</style>\n    <script>${safeJs}</script>`
      );
    await Bun.write(path.join(rootDir, "spotipulse-2025.html"), standaloneHtml);
  }

  console.log(`Built dist/ + spotipulse-2025.html (${candidates.size} candidate tokens)`);
}

if (import.meta.main) {
  if (!process.argv.includes("--serve-only")) {
    await buildApp();
  }

  if (!process.argv.includes("--build-only")) {
    const port = Number(process.env.PORT ?? 5173);
    const server = Bun.serve({
      hostname: "0.0.0.0",
      port,
      async fetch(req) {
        const url = new URL(req.url);
        let rel = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
        let file = Bun.file(path.join(distDir, rel));
        if (!(await file.exists())) {
          file = Bun.file(path.join(distDir, "index.html"));
        }
        return new Response(file);
      },
    });
    console.log(`SPOTIPULSE 2025 running at http://localhost:${server.port}/ (LAN: 0.0.0.0:${server.port})`);
  }
}
