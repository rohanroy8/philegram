import { existsSync } from "node:fs";
import { resolve } from "node:path";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

const fingerprintedTDWeb = /^(?:[a-f0-9]{20}\.wasm|(?:[\w-]+\.)?[a-f0-9]{20}\.worker\.js)$/;

function cacheTDWebFiles(directory, base) {
  const prefix = `${base}tdweb/`;
  return (request, response, next) => {
    const url = request.url ?? "";
    if (directory && url.startsWith(prefix) && (request.method === "GET" || request.method === "HEAD")) {
      const filename = url.slice(prefix.length);
      if (fingerprintedTDWeb.test(filename) && existsSync(resolve(directory, "tdweb", filename))) {
        response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }
    next();
  };
}

/** @type {import("vite").Plugin} */
const tdwebCache = {
  name: "philegram-tdweb-cache",
  configureServer(server) {
    server.middlewares.use(cacheTDWebFiles(server.config.publicDir, server.config.base));
  },
  configurePreviewServer(server) {
    const { root, base, build } = server.config;
    server.middlewares.use(cacheTDWebFiles(resolve(root, build.outDir), base));
  },
};

export default defineConfig({
  plugins: [solid(), tdwebCache],
});
