import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import dictionaryHandler from "./api/dictionary.js";
import photosHandler from "./api/photos.js";

const localApiHandlers = {
  "/api/dictionary": dictionaryHandler,
  "/api/photos": photosHandler,
};

const localApiPlugin = () => ({
  name: "local-api-functions",
  configResolved(config) {
    const env = loadEnv(config.mode, config.root, "");
    [
      "MERRIAM_WEBSTER_DICTIONARY_KEY",
      "MERRIAM_WEBSTER_THESAURUS_KEY",
      "PEXELS_KEY",
    ].forEach((name) => {
      if (!process.env[name] && env[name]) {
        process.env[name] = env[name];
      }
    });
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.method !== "GET" || !req.url) {
        next();
        return;
      }

      const requestUrl = new URL(req.url, "http://localhost");
      const handler = localApiHandlers[requestUrl.pathname];
      if (!handler) {
        next();
        return;
      }

      req.query = Object.fromEntries(requestUrl.searchParams.entries());
      const response = {
        status(statusCode) {
          res.statusCode = statusCode;
          return this;
        },
        json(payload) {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(payload));
          return this;
        },
        setHeader(name, value) {
          res.setHeader(name, value);
        },
      };

      Promise.resolve(handler(req, response)).catch((error) => {
        console.error(
          "Local API function failed:",
          error instanceof Error ? error.name : "Unknown error",
        );
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Local API function failed" }));
        }
      });
    });
  },
});

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/setupTests.js",
    css: true,
  },
});
