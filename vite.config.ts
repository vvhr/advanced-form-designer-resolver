import { defineConfig } from 'vite'
import { resolve } from 'path'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [
    dts({
      include: ['src/**/*.ts'],
      outDir: 'dist',
      rollupTypes: true
    })
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'AdvancedFormDesignerResolver',
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`
    },
    rollupOptions: {
      // 外部化依赖，不打包进库中
      external: ['vue', 'element-plus', 'advanced-ele-ui'],
      output: {
        // 为外部化的依赖提供全局变量
        globals: {
          vue: 'Vue',
          'element-plus': 'ElementPlus',
          'advanced-ele-ui': 'AdvancedEleUI'
        }
      }
    },
    // 输出目录
    outDir: 'dist',
    // 清空输出目录
    emptyOutDir: true,
    // 生成 sourcemap
    sourcemap: true
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
})
