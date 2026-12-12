import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

// Local dev only: serve the Vercel function api/tts.ts at /api/tts so `npm run dev` works without the Vercel CLI.
function apiDev(): Plugin {
  const mount = (server: { middlewares: ViteDevServer["middlewares"]; ssrLoadModule?: ViteDevServer["ssrLoadModule"] }) => {
    server.middlewares.use("/api/tts", async (req: IncomingMessage, res: ServerResponse, next) => {
      try {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const raw = Buffer.concat(chunks).toString("utf8");
        let body: unknown = undefined;
        try { body = raw ? JSON.parse(raw) : undefined; } catch { body = undefined; }
        const mod = await server.ssrLoadModule!("/api/tts.ts");
        const shim = {
          status(code: number) { res.statusCode = code; return shim; },
          setHeader(k: string, v: string) { res.setHeader(k, v); return shim; },
          json(obj: unknown) { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(obj)); },
        };
        await mod.default(Object.assign(req, { body }), shim);
      } catch (e) { next(e); }
    });
  };
  return { name: "api-dev", configureServer(server) { mount(server); } };
}

export default defineConfig({ plugins: [react(), apiDev()] });
