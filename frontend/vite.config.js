import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// PWA支持插件
// import { VitePWA } from 'vite-plugin-pwa'

// CDN配置
const cdn = {
  // 生产环境下使用CDN引入
  production: {
    externals: {
      vue: 'Vue',
      'vue-router': 'VueRouter',
      axios: 'axios',
      echarts: 'echarts'
    },
    css: [],
    js: [
      'https://cdnjs.cloudflare.com/ajax/libs/vue/3.5.13/vue.global.prod.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/vue-router/4.4.5/vue-router.global.prod.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/axios/1.7.7/axios.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/echarts/5.5.1/echarts.min.js'
    ]
  }
}

export default defineConfig({
  plugins: [
    vue()
  ],
  server: {
    port: 3003,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        // 启用WebSocket代理
        ws: true
      }
    },
    // 启用HMR热更新
    hmr: {
      overlay: true
    },
    // 启用优化的依赖预构建
    optimizeDeps: {
      esbuildOptions: {
        target: 'es2020'
      }
    }
  },
  build: {
    // 生产环境构建配置
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'terser',
    // 启用gzip和brotli压缩
    terserOptions: {
      compress: {
        drop_console: true, // 生产环境移除console
        drop_debugger: true // 生产环境移除debugger
      }
    },
    // 启用gzip压缩
    rollupOptions: {
      output: {
        // 分离第三方库
        manualChunks: {
          vue: ['vue', 'vue-router'],
          axios: ['axios'],
          echarts: ['echarts', 'vue-echarts'],
          qrcode: ['qrcode.vue'],
          vendor: (id) => id.includes('node_modules')
        },
        // 资源命名
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      },
      // CDN配置（可选）
      external: process.env.NODE_ENV === 'production' ? cdn.production.externals : {}
    },
    // 合并CSS文件，减少HTTP请求
    cssCodeSplit: false,
    // 启用依赖预构建
    preloadChunks: true,
    // 启用CSS SourceMap
    cssSourceMap: false,
    // 启用构建缓存
    cache: true
  },
  // 静态资源优化
  optimizeDeps: {
    include: ['vue', 'vue-router', 'axios', 'echarts', 'vue-echarts', 'qrcode.vue'],
    exclude: ['node_modules'],
    esbuildOptions: {
      target: 'es2020',
      // 启用Tree Shaking
      treeShaking: true
    }
  },
  // CSS优化
  css: {
    // 启用CSS模块化
    modules: {
      localsConvention: 'camelCaseOnly'
    },
    // 启用CSS预处理器缓存
    devSourcemap: false
  },
  // 服务器优化
  preview: {
    port: 8080,
    strictPort: true
  }
})