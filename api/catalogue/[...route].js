import { createCatalogueProxy } from '../../src/features/music-player/server/catalogueProxy.js';

const proxy = createCatalogueProxy();

export default async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const result = await proxy.handleRequest(url.pathname, url.searchParams, req.method || 'GET');
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(result.body));
}
