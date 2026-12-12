import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://yan.pro.br',
  // Gera sobre.html, blog/index.html (lista) e blog/titulo.html (posts). O .htaccess serve as páginas sem o ".html" no endereço.
  build: { format: 'preserve' },
  trailingSlash: 'ignore',
});
