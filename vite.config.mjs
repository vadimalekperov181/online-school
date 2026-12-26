import { defineConfig } from 'vite';

export default defineConfig({
  base:'./',
  build:{ rollupOptions:{ input: { home:'index.html', app:'app.html', crm:'crm.html', privacy:'privacy.html' } } }
});
