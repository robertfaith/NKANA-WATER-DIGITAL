import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type ProxyOptions } from "vite";

/**
 * This site talks to the same server as the complaint portal, through its own address, so staff
 * sign in once for both. The server only trusts the portal's address on this computer, so this
 * passes on requests from this site's own pages and leaves every other website refused.
 */
const server: ProxyOptions = {
  target: "http://127.0.0.1:1999",
  configure: (proxy) => {
    proxy.on("proxyReq", (outgoing, incoming) => {
      if (incoming.headers.origin === `http://${incoming.headers.host}`) outgoing.setHeader("origin", "http://localhost:5173");
    });
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // "npm run phone" also lets phones and computers on the same Wi-Fi open it
  server: { host: mode === "phone", port: 5174, strictPort: true, proxy: { "/api": server } },
}));
