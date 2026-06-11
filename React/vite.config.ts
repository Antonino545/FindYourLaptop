import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'

export default ({ mode }: { mode: string }) => {
    const env = loadEnv(mode, process.cwd(), '')

    // fallback is important to avoid undefined proxy target
    const apiUrl = env.VITE_API_URL || 'http://127.0.0.1:5000'

    return defineConfig({
        plugins: [react(), tailwindcss()],

        resolve: {
            alias: {
                '@': path.resolve(__dirname, './src'),
            },
        },

        server: {
            proxy: {
                '/ClassifiedLaptop': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                    rewrite: (path) => path,
                },
                '/SemanticSearch': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                    rewrite: (path) => path,
                },
            },
        },
        preview: {
            proxy: {
                '/ClassifiedLaptop': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                    rewrite: (path) => path,
                },
                '/SemanticSearch': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                    rewrite: (path) => path,
                },
            },
        },
    })
}