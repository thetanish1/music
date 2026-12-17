import { defineConfig } from 'vite';
import { createCatalogueProxy } from './src/features/music-player/server/catalogueProxy.js';

function attachCatalogueProxy(middlewares) {
  const proxy = createCatalogueProxy();
  middlewares.use(async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/catalogue')) {
      return next();
    }
    try {
      const url = new URL(req.url, 'http://localhost');
      const result = await proxy.handleRequest(url.pathname, url.searchParams, req.method || 'GET');
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result.body));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Proxy error' }));
    }
  });
}

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: true
  },
  plugins: [
    {
      name: 'legal-catalogue-proxy',
      configureServer(server) {
        attachCatalogueProxy(server.middlewares);
      },
      configurePreviewServer(server) {
        attachCatalogueProxy(server.middlewares);
      }
    }
  ]
});
