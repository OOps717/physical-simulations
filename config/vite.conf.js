import { defineConfig } from "vite"
import reactRefresh from "@vitejs/plugin-react-refresh"

import dotenv from "dotenv"

let config = dotenv.config({ path: "./config/.env" })
if (config && config.hasOwnProperty("parsed")) config = config.parsed

export default defineConfig({
  mode: "development",
  resolve: {
    alias: [
      { find: "Utils", replacement: "/src/utils/index.js" }
    ]
  },
  define: {
    "process.env.PV_HOST": JSON.stringify(config.PV_HOST),
    "process.env.PV_PORT": JSON.stringify(config.PV_PORT),
  },
  esBuild: {
    "jsxFactory": "h"
  },
  plugins: [
    reactRefresh()
  ]
})