import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: mode === 'yandex' ? [{
    name: 'yandex-games',
    transformIndexHtml(html) {
      return html.replace(/<!-- Yandex\.Metrika counter -->[\s\S]*?<!-- \/Yandex\.Metrika counter -->/,
        '<script src="/sdk.js"></script>');
    },
  }] : [{
    name: 'pages-entry',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replace('/src/main.ts', '/src/pages.ts'),
    },
  }],
  // Relative asset paths make the build work both at a custom domain
  // and at https://username.github.io/repository-name/.
  base: './',
  server: {
    host: true,
  },
}));
