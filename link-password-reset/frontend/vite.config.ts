import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    return {
        plugins: [react()],
        build: { commonjsOptions: { include: [/node_modules/, /supertokens-web-js/] } },
        server: { port: Number(env.VITE_WEBSITE_PORT ?? 3002), strictPort: true },
    };
});
