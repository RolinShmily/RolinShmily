import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";

const MIME_MAP: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".css": "text/css",
  ".js": "text/javascript",
};

function serveStaticFolders(): Plugin {
  const rewriteResumeRoute = (
    req: { url?: string },
    next: () => void
  ) => {
    const rawUrl = req.url || "";
    const [pathname, query] = rawUrl.split("?");
    if (pathname === "/resume" || pathname === "/resume/") {
      req.url = query ? `/resume.html?${query}` : "/resume.html";
    }
    next();
  };

  return {
    name: "serve-static-folders",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqUrl = (req as { url?: string }).url?.split("?")[0] || "";
        if (reqUrl.startsWith("/assets/")) {
          const filePath = path.join(process.cwd(), reqUrl.slice(1));
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const ext = path.extname(filePath).toLowerCase();
            if (MIME_MAP[ext]) {
              res.setHeader("Content-Type", MIME_MAP[ext]);
            }
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        rewriteResumeRoute(req as { url?: string }, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewriteResumeRoute(req as { url?: string }, next);
      });
    },
    closeBundle() {
      const src = path.join(process.cwd(), "assets");
      const dest = path.join(process.cwd(), "dist", "assets");
      // Exclude GitHub-README-only directories (badges, stats) from the web bundle.
      const README_ONLY_DIRS = new Set(["badges", "stats"]);
      if (fs.existsSync(src)) {
        fs.cpSync(src, dest, {
          recursive: true,
          filter: (entry) => {
            const rel = path.relative(src, entry);
            if (!rel) return true;
            const topDir = rel.split(path.sep)[0];
            return !README_ONLY_DIRS.has(topDir);
          },
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serveStaticFolders()],
  server: {
    port: 3000,
    open: false,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) {
            return "react";
          }
          return undefined;
        },
      },
    },
  },
});
