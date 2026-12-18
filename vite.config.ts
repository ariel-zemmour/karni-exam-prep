import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { SITE_BASE_URL } from './src/config/site';

/** §40 SEO: static canonical/OG/JSON-LD injected from the single site constant. */
const seoPlugin = {
  name: 'karni-seo',
  transformIndexHtml() {
    const title = 'מתכוננים למבחן קרני';
    const description =
      'אתר תרגול ידידותי לילדים לקראת מבחן קרני: מבחני תרגול, משחקי חשיבה ודפי חזרה להדפסה.';
    return [
      { tag: 'link', attrs: { rel: 'canonical', href: `${SITE_BASE_URL}/` }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { name: 'robots', content: 'index, follow' }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:type', content: 'website' }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:locale', content: 'he_IL' }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:site_name', content: title }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:title', content: title }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:description', content: description }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:url', content: `${SITE_BASE_URL}/` }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { property: 'og:image', content: `${SITE_BASE_URL}/og-image.svg` }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { name: 'twitter:title', content: title }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { name: 'twitter:description', content: description }, injectTo: 'head' as const },
      { tag: 'meta', attrs: { name: 'twitter:image', content: `${SITE_BASE_URL}/og-image.svg` }, injectTo: 'head' as const },
      {
        tag: 'script',
        attrs: { type: 'application/ld+json' },
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: title,
          alternateName: 'Karni Exam Prep',
          url: `${SITE_BASE_URL}/`,
          inLanguage: 'he',
          description,
        }),
        injectTo: 'head' as const,
      },
    ];
  },
};

export default defineConfig({
  plugins: [react(), seoPlugin],
  base: './',
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    environmentMatchGlobs: [['tests/storage*.test.ts', 'jsdom']],
  },
} as unknown as import('vite').UserConfig);
