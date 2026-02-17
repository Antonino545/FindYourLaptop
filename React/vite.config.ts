import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import tailwindcss from "@tailwindcss/vite"

export default ({ mode }: { mode: string }) => {
    // Load environment variables based on the current mode (development, production, etc.)
    // The third argument '' ensures we get raw values including VITE_ prefixed ones.
    const env = loadEnv(mode, process.cwd(), '');

    // Prefer VITE_API_URL, fallback to local backend
    const apiUrl = env.VITE_API_URL ;

    return defineConfig({
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: {
                "@": path.resolve(__dirname, "./src"),
            },
        },
        server: {
            proxy: {
                '/ClassifiedLaptop': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                },
            },
        },
    })
}
