// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2024-11-01",
  devtools: { enabled: false },
  modules: ["@nuxtjs/tailwindcss", "@pinia/nuxt", "@nuxtjs/i18n", "@nuxt/eslint"],
  css: ["~/assets/css/main.css"],
  app: {
    head: {
      link: [
        // The small mark (cap on blue): the full illustrated logo is unreadable at tab size.
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/png", href: "/logo.png" },
      ],
      script: [
        {
          // Apply the saved theme before first paint so there is no flash.
          // Light is the default; ThemeSwitch.vue keeps it in sync afterwards.
          innerHTML:
            "try{var d=localStorage.getItem('theme')==='dark';document.documentElement.classList.add(d?'dark':'light')}catch(e){document.documentElement.classList.add('light')}",
          tagPosition: "head",
        },
      ],
    },
  },
  runtimeConfig: {
    // Server-only: API address for server-side rendering, when the public URL isn't
    // reachable from where Nuxt runs (e.g. http://api:5000/api inside docker compose).
    // Set with NUXT_API_INTERNAL_URL; empty means "use the public URL".
    apiInternalUrl: "",
    public: {
      apiBaseUrl:
        process.env.NUXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api",
    },
  },
  i18n: {
    locales: [
      { code: "lo", name: "ລາວ", file: "lo.json" },
      { code: "en", name: "English", file: "en.json" },
    ],
    defaultLocale: "lo",
    strategy: "no_prefix", // no /lo/ or /en/ in URLs
    compilation: { strictMessage: false },
  },
  vite: {
    optimizeDeps: {
      include: ["socket.io-client"],
    },
  },
});