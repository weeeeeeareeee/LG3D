import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],

  // 允许局域网访问
  server: {
    host: "0.0.0.0",
  },
});
