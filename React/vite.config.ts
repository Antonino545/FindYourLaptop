/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'

export default ({ mode }: { mode: string }) => {
    const env = loadEnv(mode, process.cwd(), '')

    // fallback is important to avoid undefined proxy target
    const apiUrl = env.VITE_API_URL || 'http://127.0.0.1:5001'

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
                '/SubmitFeedback': {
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
                '/SubmitFeedback': {
                    target: apiUrl,
                    changeOrigin: true,
                    secure: false,
                    rewrite: (path) => path,
                },
            },
        },

        // --- NEW CHUNK SPLITTING LOGIC ---
        build: {
            // Optional: slightly bump the warning limit just in case
            chunkSizeWarningLimit: 600,
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        // If the module is coming from node_modules...
                        if (id.includes('node_modules')) {
                            // 1. Put React and React DOM in their own chunk
                            if (id.includes('react/') || id.includes('react-dom/')) {
                                return 'react-vendor';
                            }
                            // 2. Put large icon libraries (like Lucide) in their own chunk
                            if (id.includes('lucide-react')) {
                                return 'lucide-vendor';
                            }
                            // 3. Put all other external packages in a general vendor chunk
                            return 'vendor';
                        }
                    },
                },
            },
        },
    })
}