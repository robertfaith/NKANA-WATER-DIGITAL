import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * "npm run phone" lets a phone on the same Wi-Fi open the portal. The phone cannot reach
 * "localhost" on this computer, so this server passes its /api calls on to the backend.
 */
const phoneProxy = {
  "/api": {
    target: "http://127.0.0.1:1999",
    configure: (proxy: {
      on: (
        event: "proxyReq",
        listener: (
          outgoing: { setHeader: (name: string, value: string) => void },
          incoming: { headers: { origin?: string; host?: string } }
        ) => void
      ) => void;
    }) => {
      proxy.on("proxyReq", (outgoing, incoming) => {
        // The backend only trusts localhost:5173. Vouch for this portal's own pages, and
        // leave any other website's address alone so the backend still refuses it.
        if (incoming.headers.origin === `http://${incoming.headers.host}`) {
          outgoing.setHeader("origin", "http://localhost:5173");
        }
      });
    },
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // On the phone the backend is reached through this same address (see phoneProxy)
  define: mode === "phone" ? { "import.meta.env.VITE_API_URL": JSON.stringify("/api/v1") } : undefined,
  server: mode === "phone" ? { host: true, port: 5173, strictPort: true, proxy: phoneProxy } : undefined,
}));
