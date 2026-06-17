import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { Buffer } from "node:buffer";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_CONTROL_PANEL_SETTINGS,
  mergeControlPanelSettings,
  parseControlPanelSettingsYaml,
  stringifyControlPanelSettingsYaml,
} from "./src/components/twin/controlPanelSettings.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const controlPanelSettingsPath = resolve(
  __dirname,
  "public/config/control-panel-settings.yaml",
);

async function readRequestJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

async function readControlPanelSettingsFile() {
  try {
    const source = await readFile(controlPanelSettingsPath, "utf8");
    return parseControlPanelSettingsYaml(source);
  } catch {
    return mergeControlPanelSettings(DEFAULT_CONTROL_PANEL_SETTINGS);
  }
}

function controlPanelSettingsPlugin() {
  return {
    name: "lg3d-control-panel-settings",
    configureServer(server) {
      server.middlewares.use("/api/control-panel-settings", async (request, response, next) => {
        if (request.method !== "PUT") {
          next();
          return;
        }

        try {
          const existingSettings = await readControlPanelSettingsFile();
          const nextSettings = mergeControlPanelSettings(
            existingSettings,
            await readRequestJson(request),
          );

          await mkdir(dirname(controlPanelSettingsPath), { recursive: true });
          await writeFile(
            controlPanelSettingsPath,
            stringifyControlPanelSettingsYaml(nextSettings),
            "utf8",
          );

          response.statusCode = 200;
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ ok: true }));
        } catch (error) {
          response.statusCode = 500;
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({
            ok: false,
            message: error instanceof Error ? error.message : "保存失败",
          }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), controlPanelSettingsPlugin()],

  // 允许局域网访问
  server: {
    host: "0.0.0.0",
  },
});
