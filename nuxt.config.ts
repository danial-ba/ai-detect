// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // ۱. غیرفعال کردن رندر سمت سرور (اجباری برای افزونه کروم)
  ssr: false,

  app: {
    // ۲. آدرس‌دهی نسبی برای کارکرد درست فایل‌ها در پوشه dist
    baseURL: './', 
    // ۳. تغییر نام پوشه پیش‌فرض از _nuxt به assets (حل مشکل Chrome Reserved Name)
    buildAssetsDir: 'assets'
  },

  // ۴. تنظیمات خروجی Nitro برای تولید پوشه dist
  nitro: {
    output: {
      publicDir: 'dist'
    },
    // بهینه‌سازی برای محیط‌های بدون سرور
    prerender: {
      crawlLinks: true
    }
  },

  // ۵. ماژول‌های مورد نیاز
  modules: [
    '@pinia/nuxt',
    '@unocss/nuxt'
  ],

  // ۶. تنظیمات برای جلوگیری از تولید فایل‌های اضافی که کروم مسدود می‌کند
  experimental: {
    payloadExtraction: false,
    renderJsonPayloads: false
  },

  // ۷. تنظیمات بیلد برای بهینه‌سازی خروجی JS
  vite: {
    build: {
      target: 'es2022',
      minify: 'terser', // یا 'esbuild' برای سرعت بیشتر
      rollupOptions: {
        output: {
          // اطمینان از اینکه نام فایل‌ها ساده و بدون پیشوند غیرمجاز است
          entryFileNames: `assets/[name].js`,
          chunkFileNames: `assets/[name].js`,
          assetFileNames: `assets/[name].[ext]`
        }
      }
    }
  },

  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  devServer: {
    port: 4000
  }
})